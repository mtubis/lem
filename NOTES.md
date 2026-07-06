# Notatki do TASKS.md

Analiza sporządzona przed implementacją: dla każdego taska — podejście, pliki do zmiany, pułapki wynikające z faktycznego stanu kodu.

---

## Task 1: Add ROLE_SERVICE_MANAGER

**Podejście:**
`config/packages/security.yaml` obecnie ma `role_hierarchy: { ROLE_EDITOR: [ROLE_VIEWER], ROLE_ADMIN: [ROLE_EDITOR] }`. `src/Security/ResourceVoter.php` to generyczny voter — `voteOnAttribute()` w ogóle nie odwołuje się do `$subject`, decyduje wyłącznie na podstawie roli. Same YAML nie wystarczy, bo "pełne CRUD tylko na Service" wymaga rozróżnienia zasobu.

Do `ResourceVoter` wstrzyknąć `RequestStack` (autowiring już włączony) i rozpoznawać zasób po nazwie route'a (`_route` z atrybutów requestu). Nazwy route'ów są spójnie prefiksowane: `api_services_list/show/create/update/delete`, `api_business_units_*`, `api_legal_entities_*`. Dla `CREATE`/`UPDATE`/`DELETE`: dopuścić też gdy użytkownik ma `ROLE_SERVICE_MANAGER` i route zaczyna się od `api_services_`.

W `security.yaml` dodać `ROLE_SERVICE_MANAGER: [ROLE_VIEWER]` — daje darmowy read wszędzie przez istniejącą gałąź `READ`. **Nie** mapować do `ROLE_EDITOR` (to dałoby zapis też na LegalEntity/BusinessUnit).

**Pliki:**
- `backend/config/packages/security.yaml`
- `backend/src/Security/ResourceVoter.php`
- `backend/tests/Integration/PermissionsTest.php`

**Pułapki:**
- Sprawdzone bezpośrednio w `ServiceController.php`: `create()` i `index()` mają `#[IsGranted(...)]` **bez** `subject:` — `$subject` jest tam `null`. Podejście "sprawdzaj `$subject instanceof Service`" nie zadziała dla tych dwóch akcji, dlatego konieczne jest rozpoznawanie po nazwie route'a, nie po typie obiektu.
- Nie da się przekazać `subject: 'App\Entity\Service'` (string klasy) do `#[IsGranted]` jako obejście — `IsGrantedAttributeListener` traktuje string `subject` jako nazwę argumentu kontrolera do wyszukania, nie jako literał; nieistniejąca nazwa argumentu rzuci `RuntimeException` w runtime.
- Rozszerzyć `PermissionsTest.php` o pełną macierz dla nowej roli: read 200 na LE/BU/Service, create/update/delete 201/200/204 na Service, 403 na create/update/delete dla LE i BU.

---

## Task 2: Add Service Manager User Fixture

**Podejście:**
Dodać jeden wpis do tablicy `$users` w `AppFixtures::loadUsers()`, np. `['servicemanager@example.com', ['ROLE_SERVICE_MANAGER']]`. Hashowanie hasła przechodzi przez tę samą pętlę (`password123` jak pozostali).

**Pliki:**
- `backend/src/DataFixtures/AppFixtures.php`

**Pułapki:**
- `AppFixtures` to jedyne źródło danych fixture — używane i przez `make fixtures`/`make reset`, i przez `TestResetController` (`/api/_test/reset`, używane przez `cy.resetDb()` w Cypress), i przez `ApiTestCase::resetDatabase()` w PHPUnit. Jeden wpis wystarcza dla wszystkich trzech ścieżek — nie trzeba nic synchronizować osobno.
- `User::getRoles()` sam dokłada `ROLE_USER` — nie dodawać go ręcznie do fixture.

---

## Task 3: Remove Legal Entity Creation Action

**Podejście:**
Usunąć z `frontend/src/components/Navbar.tsx` wyłącznie linię:
```
{(isAdmin || isEditor) && <NavLink to="/legal-entities/new">+ New LE</NavLink>}
```
oraz nieużywane już `isAdmin`/`isEditor` (istnieją tylko dla tego linku).

**Pliki:**
- `frontend/src/components/Navbar.tsx`

**Pułapki:**
- **Nie mylić z przyciskiem `add-btn` na `LegalEntitiesPage.tsx`** — to osobny element, używany przez `legalEntities.crud.cy.ts` i `permissions.cy.ts` (klikają `[data-cy=add-btn]` i oczekują przejścia na `/legal-entities/new`). Task 3 mówi wyraźnie "z navigation bar" — usunięcie linku z Navbara, przy pozostawieniu przycisku na stronie i samego route'a `/legal-entities/new` (wraz z jego `RoleGuard`) nietkniętych, to poprawny zakres. Usunięcie też przycisku na stronie zepsułoby 3 istniejące testy cypress.
- Warto dodać w Navbar cypress negatywną asercję (`nav` nie zawiera "+ New LE") jako regresję — obecnie żaden test tego nie sprawdza.

---

## Correction (found during Task 4)

The 4 Cypress failures reported as "baseline flakiness" in Tasks 1-3
were NOT pre-existing. Root cause: Task 1 changed ResourceVoter's
constructor; the dev php container's compiled DI container
(var/cache/dev, stale because APP_DEBUG=0 disables cache
auto-invalidation) was never refreshed, so authenticated
requests 500'd during make test-fe for Tasks 1-3.
Fixed via `docker compose exec php php bin/console cache:clear
--env=dev`. True baseline going forward: 0 known failures.

---

## Task 4: Fix Dashboard Data Display

**Podejście:**
`frontend/src/pages/Dashboard.tsx` (potwierdzone odczytem) czyta `s.legalEntities.items.length` / `s.businessUnits.items.length` / `s.services.items.length` wprost z Reduxa — **bez żadnego `useEffect`/`dispatch`**. Dodać `useEffect` dispatchujący `fetchLegalEntities()`, `fetchBusinessUnits()`, `fetchServices()` (bez argumentów — pełne listy) przy mount. Doimportować `useAppDispatch`.

**Pliki:**
- `frontend/src/pages/Dashboard.tsx`

**Pułapki:**
- Bez fetchowania na dashboardzie liczniki pokazują 0/0/0 przy wejściu wprost na `/dashboard` (lub `/` — obie renderują ten komponent) po zalogowaniu, albo nieaktualne wartości jeśli dane w Reduxie pochodzą z wcześniejszej wizyty na innej podstronie.
- Podwójny fetch (jeśli użytkownik przyszedł ze strony listy) jest nieszkodliwy przy tej skali danych — nie trzeba dodawać guardów na `status === 'idle'`.

---

## Task 5: Business Unit Status Dependency

**Podejście:**
W `BusinessUnit.php` istnieje już gotowy wzorzec do skopiowania (potwierdzone odczytem): surowa kolumna `$endDate` **bez** `#[Groups]`, osobna metoda `getEndDateFormatted()` z `#[Groups(['business_unit:read'])]` + `#[SerializedName('end_date')]`. Zrobić identycznie ze `status`:

1. Usunąć `#[Groups(['business_unit:read'])]` z surowej `private Status $status` (zostawić `#[ORM\Column]`).
2. Dodać:
```php
public function isEffectivelyActive(): bool
{
    return $this->status === Status::ACTIVE
        && ($this->legalEntity === null || $this->legalEntity->getStatus() === Status::ACTIVE);
}

#[Groups(['business_unit:read'])]
#[SerializedName('status')]
public function getEffectiveStatus(): Status
{
    return $this->isEffectivelyActive() ? Status::ACTIVE : Status::INACTIVE;
}
```
3. `getStatus()`/`setStatus()` zostają bez zmian — to nadal surowa, persystowana wartość (potrzebna w Task 7).

**Pliki:**
- `backend/src/Entity/BusinessUnit.php`
- `backend/tests/Integration/BusinessUnitCrudTest.php`

**Pułapki:**
- **Kluczowy detal:** jeśli zostawi się `#[Groups]` na surowej właściwości `$status` I doda nowy getter z tym samym `SerializedName('status')`, powstają dwa konkurujące wpisy metadanych na ten sam klucz wyjściowy — zachowanie `ObjectNormalizer` staje się niezdefiniowane/kruche. Trzeba usunąć Groups z surowej właściwości, dokładnie jak w istniejącym precedensie `endDate`/`getEndDateFormatted()`.
- `applyPayload()` w `BusinessUnitController` nadal wywołuje `setStatus()` z payloadu — to zostaje, to "przełącznik" pozwalający ręcznie dezaktywować BU nawet gdy LE jest aktywne.
- Brak dziś asercji na pole `status` w `BusinessUnitCrudTest.php` — nic się nie zepsuje, ale trzeba dopisać nowy test: INACTIVE LegalEntity + ACTIVE BusinessUnit pod nim → odpowiedź ma `status: INACTIVE`.

---

## Task 6: Service Status Dependency

**Podejście:**
Analogiczny wzorzec w `Service.php`, kaskadowo przez `BusinessUnit::isEffectivelyActive()` z Task 5 (LE→BU→Service):

```php
public function isEffectivelyActive(): bool
{
    if ($this->status !== Status::ACTIVE) return false;
    if ($this->businessUnit === null || !$this->businessUnit->isEffectivelyActive()) return false;

    $today = new \DateTime('today');
    if ($this->startDate !== null && $today < $this->startDate) return false;
    if ($this->endDate !== null && $today > $this->endDate) return false;

    return true;
}

#[Groups(['service:read'])]
#[SerializedName('status')]
public function getEffectiveStatus(): Status
{
    return $this->isEffectivelyActive() ? Status::ACTIVE : Status::INACTIVE;
}
```
Usunąć `#[Groups(['service:read'])]` z surowego `$status`. `getStatus()`/`setStatus()` bez zmian.

**Pliki:**
- `backend/src/Entity/Service.php`
- `backend/tests/Integration/ServiceCrudTest.php`

**Pułapki:**
- `startDate`/`endDate` to kolumny typu `date` — porównywać z `new \DateTime('today')` (bez czasu), nie z `new \DateTime()`, żeby uniknąć szumu na granicy dnia.
- `endDate === null` oznacza usługę otwartą/bezterminową, nie "zawsze nieaktywną" — warunek nieaktywności tylko gdy `endDate !== null && today > endDate`.
- Zależność od Task 5 — `BusinessUnit::isEffectivelyActive()` musi istnieć wcześniej lub być wdrożone razem.
- Nowe testy powinny budować daty względem "teraz" (jak `AppFixtures` robi `dateTimeBetween('-2 years', 'now')`), nie na sztywnych datach absolutnych — inaczej test przestanie być miarodajny z czasem.
- Uważać na interakcję z Task 7: `isEffectivelyActive()`/`getEffectiveStatus()` nie mogą przeciekać do zapytania o kolizje dat (patrz niżej) — to dwa osobne pojęcia "statusu".

---

## Task 7: Service Date Collision Validation

**Podejście:**
Ręcznie w kontrolerze, obok istniejącego sprawdzenia `end_date < start_date` w `ServiceController::create()`/`update()` (ten sam styl: surowy `JsonResponse` 400, z pominięciem `ValidationErrorResponseTrait`). W projekcie nie ma `src/Validator/` ani żadnego custom constraint — jedyny precedens cross-field to właśnie ten ręczny check w tym samym kontrolerze, więc trzymanie się tego stylu jest spójne z resztą kodu.

Mechanika:
- Dodać do `ServiceRepository` metodę `findOverlappingActive(BusinessUnit $bu, \DateTimeInterface $start, ?\DateTimeInterface $end, ?int $excludeId): array` — `s.businessUnit = :bu AND s.status = 'ACTIVE'`, predykat nakładania się `(:end IS NULL OR s.startDate <= :end) AND (s.endDate IS NULL OR s.endDate >= :start)`, plus `s.id != :excludeId` przy update.
- W `create()`/`update()`, **po** istniejącym sprawdzeniu `end_date < start_date` i **przed** `persist()`/`flush()`: uruchomić zapytanie tylko `if ($service->getStatus() === Status::ACTIVE)`.
- W `update()` zawsze przekazywać `$service->getId()` jako `$excludeId`.

**Pliki:**
- `backend/src/Controller/ServiceController.php`
- `backend/src/Repository/ServiceRepository.php`
- `backend/tests/Integration/ServiceCrudTest.php`

**Pułapki (najważniejsza część tego taska):**
- **Zapytanie MUSI używać surowej, persystowanej kolumny `status` (`s.status = 'ACTIVE'`), NIGDY `getEffectiveStatus()`/`isEffectivelyActive()` z Task 5/6.** Te obliczeniowe gettery zależą od stanu BU/LE i dat i "pływają" w czasie — użycie ich tutaj sprawiłoby, że walidacja przestałaby być stabilną regułą opartą wyłącznie na danych trwałych, co task wprost zabrania ("NOT the calculated/returned status").
- To zamierzone, że API odrzuci create/update jako "nakładająca się aktywna usługa" nawet gdy *efektywny* zwracany status tej usługi wyświetlałby się jako `INACTIVE` (np. bo jej BU jest aktualnie nieaktywne) — walidacja działa czysto na surowej fladze, niezależnie od wartości obliczeniowej. Warto to jawnie skomentować w kodzie, bo z zewnątrz wygląda jak błąd.
- `applyPayload()` domyślnie ustawia `Service::$status` na `Status::ACTIVE` — payload create bez klucza `status` i tak podlega tej walidacji. Nowe testy tworzące wiele usług na jednym BU w innym celu (np. CRUD) muszą albo mieć nienakładające się daty, albo jawny `status: INACTIVE`.
- Kolejność: zapytanie o kolizje dopiero po sprawdzeniu `end_date < start_date` (nie odpytywać z odwróconym zakresem).
- Kształt odpowiedzi zgodny z istniejącym precedensem: `['errors' => ['start_date' => '...']]`, HTTP 400, bez `validationErrors()`.
- Nowe testy: (a) dwie usługi ACTIVE z nakładającymi się datami na tym samym BU → druga odrzucona 400; (b) jak wyżej, ale jedna INACTIVE → obie przechodzą; (c) update usługi bez zmiany jej własnych dat → przechodzi (self-exclusion działa); (d) nakładające się usługi na różnych BU → obie przechodzą.

---

## Task 8: Service Report

**Podejście:**
Nowe endpointy backendowe nie są potrzebne — `GET /api/services`/`/api/business-units`/`/api/legal-entities` zwracają pełne, niestronicowane listy, a `Service.business_unit` i `BusinessUnit.legal_entity` już zawierają `{id, name}` (potwierdzone w `types/index.ts`). Wystarczy jednohopowy join po stronie klienta: `service.business_unit.id` → dopasowanie w slice `businessUnits` → `.legal_entity.name` tej jednostki, bez potrzeby slice'a `legalEntities`.

- Nowa strona `frontend/src/pages/ServiceReportPage.tsx`. Przy mount dispatchować bezwarunkowo `fetchServices()` i `fetchBusinessUnits()` (ten sam problem co w Task 4 — użytkownik może wejść na raport bez wcześniejszej wizyty na listach).
- Filtry (business unit, legal entity, service status) jako lokalny `useState` + trzy `<select>`, filtrowanie tablicy po joinie, przed renderem.
- Ponowne użycie `ResourceTable`/`Column<T>` z `canEdit={false} canDelete={false}` (kolumna akcji po prostu się nie wyrenderuje) i `StatusBadge` — spójność `data-cy` z resztą aplikacji.
- Nowy route `/reports/services` w `AppRoutes.tsx`, opakowany tylko w `ProtectedRoute` (bez `RoleGuard`) — spójnie z pozostałymi route'ami list.
- Nowy link w `Navbar.tsx` (Task 3 usuwa inny link — ten task dodaje własny, niezależny).

**Pliki:**
- `frontend/src/pages/ServiceReportPage.tsx` (nowy)
- `frontend/src/routes/AppRoutes.tsx`
- `frontend/src/components/Navbar.tsx`
- `frontend/cypress/e2e/serviceReport.cy.ts` (nowy)

**Pułapki:**
- Filtrować po `service.status` tak, jak go zwraca `GET /api/services` — po Task 6 to już wartość efektywna/obliczona; nie przeliczać niczego ponownie po stronie klienta.
- Ten raport i raport z Task 9 będą miały podobną logikę joinu (lookup BU po id) — warto wydzielić wspólny helper, żeby uniknąć rozjazdu, zwłaszcza że Task 9 potrzebuje dodatkowego hopu, którego Task 8 nie potrzebuje.

---

## Task 9: Business Unit Report

**Podejście:**
Też bez nowych endpointów backendowych, ale join jest szerszy niż w Task 8: wyświetlenie statusu legal entity wymaga slice'a `legalEntities` (embedded `legal_entity` w BusinessUnit ma tylko `{id, name}`, bez statusu — potwierdzone w `types/index.ts`), a filtrowanie po nazwie/statusie usługi wymaga krzyżowego odniesienia do slice'a `services` po `business_unit.id`.

- Nowa strona `frontend/src/pages/BusinessUnitReportPage.tsx`. Przy mount dispatchować `fetchLegalEntities()`, `fetchBusinessUnits()`, `fetchServices()` — wszystkie trzy, bezwarunkowo.
- Wiersz = każdy BusinessUnit; nazwa+status LE przez `businessUnit.legal_entity.id` → lookup w `legalEntities.items`.
- Filtry: legal entity, status LE, business unit, status BU (bezpośrednio na złączonym wierszu), nazwa usługi, status usługi — jako filtr egzystencjalny: `services.items.filter(s => s.business_unit.id === bu.id).some(s => pasuje)`.
- Wyświetlane statusy BU i LE brane wprost z odpowiedzi API (po Task 5 są już efektywne) — bez ponownego przeliczania po stronie klienta.
- Nowy route `/reports/business-units`, bez `RoleGuard`, nowy link w `Navbar.tsx` obok linku z Task 8.

**Pliki:**
- `frontend/src/pages/BusinessUnitReportPage.tsx` (nowy)
- `frontend/src/routes/AppRoutes.tsx`
- `frontend/src/components/Navbar.tsx`
- `frontend/cypress/e2e/businessUnitReport.cy.ts` (nowy)
- `frontend/src/utils/reportJoins.ts` (opcjonalny, wspólny helper joinów dla Task 8 i 9)

**Pułapki:**
- **Niejednoznaczność w TASKS.md, przyjęta interpretacja:** lista pól raportu (info BU, nazwa+status LE, status BU) nie zawiera żadnej kolumny usługi, a mimo to ma być "filterable by ... service name, service status". Skoro ziarnem raportu jest business unit (nie usługa), jedyna sensowna interpretacja to filtr egzystencjalny — pokazuj BU, które mają ≥1 usługę pasującą do wybranej nazwy/statusu — a nie osobny wiersz per usługa. Warto to jawnie zapisać w dokumentacji/PR, bo TASKS.md tego nie precyzuje.
- Filtry po nazwie/statusie usługi łatwo zaimplementować błędnie jako kolumny zamiast filtrów egzystencjalnych — pola do wyświetlenia i pola do filtrowania to świadomie różne zbiory w treści taska.
- Filtrowanie client-side rzędu (usługi × BU) jest trywialne przy skali fixture (~80 × ~30) — nie trzeba pamiętać wyników przez memoizowane selektory, choć `useMemo` na złączonej/filtrowanej tablicy to rozsądny drobny usprawniacz.

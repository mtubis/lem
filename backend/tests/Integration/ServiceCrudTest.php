<?php

namespace App\Tests\Integration;

class ServiceCrudTest extends ApiTestCase
{
    private function createParentChain(string $leStatus = 'ACTIVE', string $buStatus = 'ACTIVE'): array
    {
        $res = $this->request('POST', '/api/legal-entities', ['name' => 'LE', 'status' => $leStatus]);
        $leId = $res['body']['id'];
        $res = $this->request('POST', '/api/business-units', [
            'name' => 'BU', 'status' => $buStatus, 'legal_entity_id' => $leId,
        ]);
        return [$leId, $res['body']['id']];
    }

    public function test_full_crud_lifecycle(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => '2024-01-01',
            'end_date' => null,
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $this->assertSame('Streaming', $res['body']['name']);
        $this->assertSame('2024-01-01', $res['body']['start_date']);
        $this->assertSame($buId, $res['body']['business_unit']['id']);
        $id = $res['body']['id'];

        $res = $this->request('PUT', '/api/services/'.$id, [
            'name' => 'Odds',
            'status' => 'INACTIVE',
            'end_date' => '2024-06-30',
        ]);
        $this->assertSame(200, $res['status']);
        $this->assertSame('Odds', $res['body']['name']);
        $this->assertSame('2024-06-30', $res['body']['end_date']);

        $res = $this->request('DELETE', '/api/services/'.$id);
        $this->assertSame(204, $res['status']);
    }

    public function test_create_validates_missing_business_unit(): void
    {
        $this->loginAs('admin@example.com');
        $res = $this->request('POST', '/api/services', [
            'name' => 'Data', 'start_date' => '2024-01-01', 'status' => 'ACTIVE',
        ]);
        $this->assertSame(400, $res['status']);
        $this->assertArrayHasKey('businessUnit', $res['body']['errors']);
    }

    public function test_create_validates_missing_name(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $res = $this->request('POST', '/api/services', [
            'start_date' => '2024-01-01', 'status' => 'ACTIVE', 'business_unit_id' => $buId,
        ]);
        $this->assertSame(400, $res['status']);
    }

    public function test_create_validates_end_date_before_start_date(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $res = $this->request('POST', '/api/services', [
            'name' => 'Markets',
            'start_date' => '2024-06-01',
            'end_date' => '2024-01-01',
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(400, $res['status']);
        $this->assertArrayHasKey('end_date', $res['body']['errors']);
    }

    public function test_list_filters_by_business_unit(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();
        $res = $this->request('GET', '/api/services?businessUnit='.$buId);
        $this->assertSame(200, $res['status']);
        $this->assertSame([], $res['body']);
    }

    public function test_active_service_within_validity_period_on_active_bu_reports_active(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $start = (new \DateTime())->modify('-30 days')->format('Y-m-d');
        $end = (new \DateTime())->modify('+30 days')->format('Y-m-d');

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => $start,
            'end_date' => $end,
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $this->assertSame('ACTIVE', $res['body']['status']);
        $this->assertSame('ACTIVE', $res['body']['raw_status']);
    }

    public function test_active_service_on_inactive_business_unit_reports_inactive(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain('ACTIVE', 'INACTIVE');

        $start = (new \DateTime())->modify('-30 days')->format('Y-m-d');

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => $start,
            'end_date' => null,
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $this->assertSame('INACTIVE', $res['body']['status']);
        $this->assertSame('ACTIVE', $res['body']['raw_status']);
    }

    public function test_active_service_on_bu_under_inactive_legal_entity_reports_inactive(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain('INACTIVE', 'ACTIVE');

        $start = (new \DateTime())->modify('-30 days')->format('Y-m-d');

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => $start,
            'end_date' => null,
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $this->assertSame('INACTIVE', $res['body']['status']);
        $this->assertSame('ACTIVE', $res['body']['raw_status']);
    }

    public function test_active_service_not_yet_started_reports_inactive(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $start = (new \DateTime())->modify('+10 days')->format('Y-m-d');

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => $start,
            'end_date' => null,
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $this->assertSame('INACTIVE', $res['body']['status']);
        $this->assertSame('ACTIVE', $res['body']['raw_status']);
    }

    public function test_active_service_already_ended_reports_inactive(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $start = (new \DateTime())->modify('-60 days')->format('Y-m-d');
        $end = (new \DateTime())->modify('-10 days')->format('Y-m-d');

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => $start,
            'end_date' => $end,
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $this->assertSame('INACTIVE', $res['body']['status']);
        $this->assertSame('ACTIVE', $res['body']['raw_status']);
    }

    public function test_active_service_with_open_ended_date_stays_active(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $start = (new \DateTime())->modify('-365 days')->format('Y-m-d');

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => $start,
            'end_date' => null,
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $this->assertSame('ACTIVE', $res['body']['status']);
        $this->assertSame('ACTIVE', $res['body']['raw_status']);
    }

    // --- Task 7: date collision validation ---------------------------------

    public function test_overlapping_active_services_on_same_business_unit_are_rejected(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => '2025-01-01',
            'end_date' => '2025-06-30',
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));

        // Overlaps the first service's range (2025-03-01 falls inside it).
        $res = $this->request('POST', '/api/services', [
            'name' => 'Odds',
            'start_date' => '2025-03-01',
            'end_date' => '2025-09-30',
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(400, $res['status'], json_encode($res));
        $this->assertArrayHasKey('start_date', $res['body']['errors']);
    }

    public function test_overlapping_services_are_allowed_when_one_is_inactive(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => '2025-01-01',
            'end_date' => '2025-06-30',
            'status' => 'INACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));

        $res = $this->request('POST', '/api/services', [
            'name' => 'Odds',
            'start_date' => '2025-03-01',
            'end_date' => '2025-09-30',
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
    }

    public function test_updating_a_service_without_changing_its_dates_does_not_collide_with_itself(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => '2025-01-01',
            'end_date' => '2025-06-30',
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $id = $res['body']['id'];

        // Change an unrelated field (name is a fixed enum, so use a different
        // valid value) while leaving dates/status/business unit untouched —
        // this must not collide with the service's own pre-existing row.
        $res = $this->request('PUT', '/api/services/'.$id, ['name' => 'Odds']);
        $this->assertSame(200, $res['status'], json_encode($res));
        $this->assertSame('Odds', $res['body']['name']);
    }

    public function test_overlapping_services_on_different_business_units_are_allowed(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId1] = $this->createParentChain();
        [$_, $buId2] = $this->createParentChain();

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => '2025-01-01',
            'end_date' => '2025-06-30',
            'status' => 'ACTIVE',
            'business_unit_id' => $buId1,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));

        $res = $this->request('POST', '/api/services', [
            'name' => 'Odds',
            'start_date' => '2025-01-01',
            'end_date' => '2025-06-30',
            'status' => 'ACTIVE',
            'business_unit_id' => $buId2,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
    }

    public function test_back_to_back_same_day_handoff_counts_as_overlap(): void
    {
        $this->loginAs('admin@example.com');
        [$_, $buId] = $this->createParentChain();

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'start_date' => '2025-01-01',
            'end_date' => '2025-06-30',
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));

        // Starts exactly on the day the first one ends — inclusive boundary,
        // so this counts as an overlap and must be rejected.
        $res = $this->request('POST', '/api/services', [
            'name' => 'Odds',
            'start_date' => '2025-06-30',
            'end_date' => '2025-12-31',
            'status' => 'ACTIVE',
            'business_unit_id' => $buId,
        ]);
        $this->assertSame(400, $res['status'], json_encode($res));
        $this->assertArrayHasKey('start_date', $res['body']['errors']);
    }
}
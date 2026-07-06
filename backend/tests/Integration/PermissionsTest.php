<?php

namespace App\Tests\Integration;

use App\Entity\User;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

class PermissionsTest extends ApiTestCase
{
    private function createServiceManager(string $email = 'service_manager_test@example.com'): void
    {
        $hasher = static::getContainer()->get(UserPasswordHasherInterface::class);
        $user = (new User())
            ->setEmail($email)
            ->setRoles(['ROLE_SERVICE_MANAGER']);
        $user->setPassword($hasher->hashPassword($user, 'password123'));
        $this->em->persist($user);
        $this->em->flush();
    }

    public function test_unauthenticated_cannot_list(): void
    {
        $res = $this->request('GET', '/api/legal-entities');
        $this->assertSame(401, $res['status']);
    }

    public function test_viewer_can_read_but_not_create(): void
    {
        $this->loginAs('viewer@example.com');
        $res = $this->request('GET', '/api/legal-entities');
        $this->assertSame(200, $res['status']);

        $res = $this->request('POST', '/api/legal-entities', ['name' => 'X', 'status' => 'ACTIVE']);
        $this->assertSame(403, $res['status']);
    }

    public function test_editor_can_create_and_update_but_not_delete(): void
    {
        $this->loginAs('editor@example.com');

        $res = $this->request('POST', '/api/legal-entities', ['name' => 'Editor LE', 'status' => 'ACTIVE']);
        $this->assertSame(201, $res['status'], json_encode($res));
        $id = $res['body']['id'];

        $res = $this->request('PUT', '/api/legal-entities/'.$id, ['name' => 'Updated LE']);
        $this->assertSame(200, $res['status']);

        $res = $this->request('DELETE', '/api/legal-entities/'.$id);
        $this->assertSame(403, $res['status']);
    }

    public function test_admin_can_delete(): void
    {
        $this->loginAs('admin@example.com');
        $res = $this->request('POST', '/api/legal-entities', ['name' => 'To delete', 'status' => 'ACTIVE']);
        $id = $res['body']['id'];

        $res = $this->request('DELETE', '/api/legal-entities/'.$id);
        $this->assertSame(204, $res['status']);
    }

    public function test_viewer_cannot_delete_services(): void
    {
        $this->loginAs('viewer@example.com');
        $list = $this->request('GET', '/api/services');
        $id = $list['body'][0]['id'];
        $res = $this->request('DELETE', '/api/services/'.$id);
        $this->assertSame(403, $res['status']);
    }

    public function test_editor_cannot_delete_business_unit(): void
    {
        $this->loginAs('editor@example.com');
        $list = $this->request('GET', '/api/business-units');
        $id = $list['body'][0]['id'];
        $res = $this->request('DELETE', '/api/business-units/'.$id);
        $this->assertSame(403, $res['status']);
    }

    public function test_service_manager_can_read_everything(): void
    {
        $this->createServiceManager();
        $this->loginAs('service_manager_test@example.com');

        $this->assertSame(200, $this->request('GET', '/api/legal-entities')['status']);
        $this->assertSame(200, $this->request('GET', '/api/business-units')['status']);
        $this->assertSame(200, $this->request('GET', '/api/services')['status']);
    }

    public function test_service_manager_full_crud_on_services(): void
    {
        $this->createServiceManager();

        // Create a dedicated business unit (as admin, since the service manager
        // cannot) rather than reusing an arbitrary fixture business unit, which
        // may already carry an overlapping active service (Task 7 validation).
        $this->loginAs('admin@example.com');
        $le = $this->request('POST', '/api/legal-entities', ['name' => 'SM CRUD Test LE', 'status' => 'ACTIVE']);
        $bu = $this->request('POST', '/api/business-units', [
            'name' => 'SM CRUD Test BU', 'status' => 'ACTIVE', 'legal_entity_id' => $le['body']['id'],
        ]);

        $this->loginAs('service_manager_test@example.com');

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'status' => 'ACTIVE',
            'start_date' => '2024-01-01',
            'business_unit_id' => $bu['body']['id'],
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $id = $res['body']['id'];

        $res = $this->request('PUT', '/api/services/'.$id, ['status' => 'INACTIVE']);
        $this->assertSame(200, $res['status']);

        $res = $this->request('DELETE', '/api/services/'.$id);
        $this->assertSame(204, $res['status']);
    }

    public function test_service_manager_cannot_write_legal_entities_or_business_units(): void
    {
        $this->createServiceManager();
        $this->loginAs('service_manager_test@example.com');

        $legalEntity = $this->request('GET', '/api/legal-entities')['body'][0];
        $businessUnit = $this->request('GET', '/api/business-units')['body'][0];

        $res = $this->request('POST', '/api/legal-entities', ['name' => 'X', 'status' => 'ACTIVE']);
        $this->assertSame(403, $res['status']);

        $res = $this->request('PUT', '/api/legal-entities/'.$legalEntity['id'], ['name' => 'Y']);
        $this->assertSame(403, $res['status']);

        $res = $this->request('DELETE', '/api/legal-entities/'.$legalEntity['id']);
        $this->assertSame(403, $res['status']);

        $res = $this->request('POST', '/api/business-units', ['name' => 'X', 'status' => 'ACTIVE', 'legal_entity_id' => $legalEntity['id']]);
        $this->assertSame(403, $res['status']);

        $res = $this->request('PUT', '/api/business-units/'.$businessUnit['id'], ['name' => 'Y']);
        $this->assertSame(403, $res['status']);

        $res = $this->request('DELETE', '/api/business-units/'.$businessUnit['id']);
        $this->assertSame(403, $res['status']);
    }

    public function test_service_manager_fixture_user_is_available_after_fixture_load(): void
    {
        // Unlike the tests above (which build a ROLE_SERVICE_MANAGER user manually to test
        // the voter/role behavior in isolation), this test logs in as the real fixture user
        // created by AppFixtures::loadUsers() to verify the fixture entry itself is wired up
        // correctly end-to-end.
        $this->loginAs('servicemanager@example.com');

        $this->assertSame(200, $this->request('GET', '/api/legal-entities')['status']);

        // Dedicated business unit, not an arbitrary fixture one — see comment
        // in test_service_manager_full_crud_on_services() above.
        $this->loginAs('admin@example.com');
        $le = $this->request('POST', '/api/legal-entities', ['name' => 'SM Fixture Test LE', 'status' => 'ACTIVE']);
        $bu = $this->request('POST', '/api/business-units', [
            'name' => 'SM Fixture Test BU', 'status' => 'ACTIVE', 'legal_entity_id' => $le['body']['id'],
        ]);
        $this->loginAs('servicemanager@example.com');

        $res = $this->request('POST', '/api/services', [
            'name' => 'Streaming',
            'status' => 'ACTIVE',
            'start_date' => '2024-01-01',
            'business_unit_id' => $bu['body']['id'],
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));

        $res = $this->request('POST', '/api/legal-entities', ['name' => 'X', 'status' => 'ACTIVE']);
        $this->assertSame(403, $res['status']);
    }
}
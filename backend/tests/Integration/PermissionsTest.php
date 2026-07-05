<?php

namespace App\Tests\Integration;

class PermissionsTest extends ApiTestCase
{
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
}
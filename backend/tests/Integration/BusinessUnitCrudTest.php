<?php

namespace App\Tests\Integration;

class BusinessUnitCrudTest extends ApiTestCase
{
    public function test_full_crud_lifecycle(): void
    {
        $this->loginAs('admin@example.com');

        // create legal entity first
        $res = $this->request('POST', '/api/legal-entities', ['name' => 'Parent LE', 'status' => 'ACTIVE']);
        $leId = $res['body']['id'];

        $res = $this->request('POST', '/api/business-units', [
            'name' => 'BU Alpha',
            'status' => 'ACTIVE',
            'legal_entity_id' => $leId,
            'end_date' => null,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $this->assertSame('BU Alpha', $res['body']['name']);
        $this->assertSame($leId, $res['body']['legal_entity']['id']);
        $id = $res['body']['id'];

        $res = $this->request('PUT', '/api/business-units/'.$id, [
            'name' => 'BU Alpha 2',
            'status' => 'INACTIVE',
            'end_date' => '2027-01-15',
        ]);
        $this->assertSame(200, $res['status']);
        $this->assertSame('2027-01-15', $res['body']['end_date']);

        $res = $this->request('DELETE', '/api/business-units/'.$id);
        $this->assertSame(204, $res['status']);
    }

    public function test_list_filters_by_legal_entity(): void
    {
        $this->loginAs('admin@example.com');
        $res = $this->request('POST', '/api/legal-entities', ['name' => 'Filter LE', 'status' => 'ACTIVE']);
        $leId = $res['body']['id'];

        $all = $this->request('GET', '/api/business-units');
        $this->assertSame(200, $all['status']);

        $filtered = $this->request('GET', '/api/business-units?legalEntity='.$leId);
        $this->assertSame(200, $filtered['status']);
        $this->assertSame([], $filtered['body']);
    }

    public function test_create_validates_missing_legal_entity(): void
    {
        $this->loginAs('admin@example.com');
        $res = $this->request('POST', '/api/business-units', ['name' => 'Orphan', 'status' => 'ACTIVE']);
        $this->assertSame(400, $res['status']);
        $this->assertArrayHasKey('legalEntity', $res['body']['errors']);
    }

    public function test_create_validates_blank_name(): void
    {
        $this->loginAs('admin@example.com');
        $res = $this->request('POST', '/api/legal-entities', ['name' => 'X', 'status' => 'ACTIVE']);
        $leId = $res['body']['id'];

        $res = $this->request('POST', '/api/business-units', ['name' => '', 'legal_entity_id' => $leId]);
        $this->assertSame(400, $res['status']);
        $this->assertArrayHasKey('name', $res['body']['errors']);
    }

    public function test_active_business_unit_under_inactive_legal_entity_reports_inactive(): void
    {
        $this->loginAs('admin@example.com');

        $le = $this->request('POST', '/api/legal-entities', ['name' => 'Inactive LE', 'status' => 'INACTIVE']);
        $leId = $le['body']['id'];

        $res = $this->request('POST', '/api/business-units', [
            'name' => 'BU under inactive LE',
            'status' => 'ACTIVE',
            'legal_entity_id' => $leId,
            'end_date' => null,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));

        // Effective status is dragged down to INACTIVE by the parent legal entity...
        $this->assertSame('INACTIVE', $res['body']['status']);
        // ...but the raw, persisted status is still what was actually stored.
        $this->assertSame('ACTIVE', $res['body']['raw_status']);

        // Same on a fresh GET, not just the create response.
        $id = $res['body']['id'];
        $show = $this->request('GET', '/api/business-units/'.$id);
        $this->assertSame('INACTIVE', $show['body']['status']);
        $this->assertSame('ACTIVE', $show['body']['raw_status']);
    }

    public function test_active_business_unit_under_active_legal_entity_reports_active(): void
    {
        $this->loginAs('admin@example.com');

        $le = $this->request('POST', '/api/legal-entities', ['name' => 'Active LE', 'status' => 'ACTIVE']);
        $leId = $le['body']['id'];

        $res = $this->request('POST', '/api/business-units', [
            'name' => 'BU under active LE',
            'status' => 'ACTIVE',
            'legal_entity_id' => $leId,
            'end_date' => null,
        ]);
        $this->assertSame(201, $res['status'], json_encode($res));
        $this->assertSame('ACTIVE', $res['body']['status']);
        $this->assertSame('ACTIVE', $res['body']['raw_status']);
    }
}
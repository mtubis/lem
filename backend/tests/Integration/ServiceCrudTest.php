<?php

namespace App\Tests\Integration;

class ServiceCrudTest extends ApiTestCase
{
    private function createParentChain(): array
    {
        $res = $this->request('POST', '/api/legal-entities', ['name' => 'LE', 'status' => 'ACTIVE']);
        $leId = $res['body']['id'];
        $res = $this->request('POST', '/api/business-units', [
            'name' => 'BU', 'status' => 'ACTIVE', 'legal_entity_id' => $leId,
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
}
<?php

namespace App\Tests\Integration;

class TestResetTest extends ApiTestCase
{
    public function test_reset_endpoint_reloads_fixtures(): void
    {
        $this->loginAs('admin@example.com');

        // create an extra legal entity
        $res = $this->request('POST', '/api/legal-entities', ['name' => 'Extra', 'status' => 'ACTIVE']);
        $this->assertSame(201, $res['status']);

        $before = $this->request('GET', '/api/legal-entities');
        $countBefore = count($before['body']);
        $this->assertGreaterThan(10, $countBefore);

        // reset
        $res = $this->request('POST', '/api/_test/reset');
        $this->assertSame(200, $res['status']);

        // need to re-login since session is destroyed
        $this->loginAs('admin@example.com');
        $after = $this->request('GET', '/api/legal-entities');
        $this->assertSame(10, count($after['body']));
    }

    public function test_reset_is_public(): void
    {
        $res = $this->request('POST', '/api/_test/reset');
        $this->assertSame(200, $res['status']);
    }
}
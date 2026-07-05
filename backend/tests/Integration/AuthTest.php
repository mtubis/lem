<?php

namespace App\Tests\Integration;

class AuthTest extends ApiTestCase
{
    public function test_login_success(): void
    {
        $this->loginAs('admin@example.com');
        $body = json_decode($this->client->getResponse()->getContent(), true);
        $this->assertSame('admin@example.com', $body['email']);
        $this->assertContains('ROLE_ADMIN', $body['roles']);
    }

    public function test_login_invalid_password(): void
    {
        $this->client->request('POST', '/api/login', [], [], ['CONTENT_TYPE' => 'application/json'], json_encode([
            'email' => 'admin@example.com', 'password' => 'wrong',
        ]));
        $this->assertSame(401, $this->client->getResponse()->getStatusCode());
    }

    public function test_login_unknown_user(): void
    {
        $this->client->request('POST', '/api/login', [], [], ['CONTENT_TYPE' => 'application/json'], json_encode([
            'email' => 'nobody@example.com', 'password' => 'x',
        ]));
        $this->assertSame(401, $this->client->getResponse()->getStatusCode());
    }

    public function test_login_missing_fields(): void
    {
        $this->client->request('POST', '/api/login', [], [], ['CONTENT_TYPE' => 'application/json'], json_encode([]));
        $this->assertSame(401, $this->client->getResponse()->getStatusCode());
    }

    public function test_me_requires_auth(): void
    {
        $res = $this->request('GET', '/api/me');
        $this->assertSame(401, $res['status']);
    }

    public function test_me_returns_current_user(): void
    {
        $this->loginAs('viewer@example.com');
        $res = $this->request('GET', '/api/me');
        $this->assertSame(200, $res['status']);
        $this->assertSame('viewer@example.com', $res['body']['email']);
    }
}
<?php

namespace App\Tests\Integration;

use App\DataFixtures\AppFixtures;
use Doctrine\Common\DataFixtures\Executor\ORMExecutor;
use Doctrine\Common\DataFixtures\Purger\ORMPurger;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpKernel\KernelInterface;

abstract class ApiTestCase extends WebTestCase
{
    protected KernelBrowser $client;
    protected EntityManagerInterface $em;

    protected function setUp(): void
    {
        parent::setUp();
        static::bootKernel();
        $container = static::getContainer();
        $this->em = $container->get(EntityManagerInterface::class);
        $this->client = $container->get('test.client');
        $this->resetDatabase();
    }

    protected function tearDown(): void
    {
        $this->em->clear();
        parent::tearDown();
    }

    protected function resetDatabase(): void
    {
        $purger = new ORMPurger($this->em);
        $purger->setPurgeMode(ORMPurger::PURGE_MODE_DELETE);
        $executor = new ORMExecutor($this->em, $purger);
        $executor->execute([
            static::getContainer()->get(AppFixtures::class),
        ], append: false);
    }

    protected function loginAs(string $email, string $password = 'password123'): void
    {
        $this->client->request('POST', '/api/login', [], [], [
            'CONTENT_TYPE' => 'application/json',
        ], json_encode(['email' => $email, 'password' => $password]));

        $response = $this->client->getResponse();
        if ($response->getStatusCode() !== 200) {
            throw new \RuntimeException(sprintf('Login failed for %s: %d %s', $email, $response->getStatusCode(), $response->getContent()));
        }
    }

    protected function request(string $method, string $uri, ?array $body = null): array
    {
        $server = ['CONTENT_TYPE' => 'application/json'];
        $content = $body !== null ? json_encode($body) : null;
        $this->client->request($method, $uri, [], [], $server, $content);
        $resp = $this->client->getResponse();
        $data = json_decode($resp->getContent(), true);
        return [
            'status' => $resp->getStatusCode(),
            'body' => $data,
            'raw' => $resp->getContent(),
        ];
    }
}
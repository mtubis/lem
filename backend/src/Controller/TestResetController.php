<?php

namespace App\Controller;

use App\DataFixtures\AppFixtures;
use Doctrine\Bundle\DoctrineBundle\Registry;
use Doctrine\Common\DataFixtures\Executor\ORMExecutor;
use Doctrine\Common\DataFixtures\Purger\ORMPurger;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Truncates all tables and reloads fixtures. Available in ALL environments.
 * WARNING: this destroys all data — do not expose in production.
 */
class TestResetController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly AppFixtures $appFixtures,
    ) {
    }

    #[Route('/api/_test/reset', name: 'api_test_reset', methods: ['POST'])]
    public function reset(): JsonResponse
    {
        $purger = new ORMPurger($this->entityManager);
        $purger->setPurgeMode(ORMPurger::PURGE_MODE_DELETE);
        $executor = new ORMExecutor($this->entityManager, $purger);
        $executor->execute([$this->appFixtures], append: false);

        return new JsonResponse(['status' => 'reset', 'fixtures' => 'loaded']);
    }
}
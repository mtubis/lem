<?php

namespace App\Repository;

use App\Entity\BusinessUnit;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<BusinessUnit>
 */
class BusinessUnitRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, BusinessUnit::class);
    }

    public function findByLegalEntity(int $legalEntityId): array
    {
        return $this->createQueryBuilder('bu')
            ->andWhere('bu.legalEntity = :le')
            ->setParameter('le', $legalEntityId)
            ->orderBy('bu.id', 'ASC')
            ->getQuery()
            ->getResult();
    }
}
<?php

namespace App\Repository;

use App\Entity\BusinessUnit;
use App\Entity\Service;
use App\Enum\Status;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Service>
 */
class ServiceRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Service::class);
    }

    public function findByBusinessUnit(int $businessUnitId): array
    {
        return $this->createQueryBuilder('s')
            ->andWhere('s.businessUnit = :bu')
            ->setParameter('bu', $businessUnitId)
            ->orderBy('s.id', 'ASC')
            ->getQuery()
            ->getResult();
    }

    /**
     * Finds services on the same business unit whose date range overlaps
     * [$start, $end] AND whose raw, persisted status is ACTIVE.
     *
     * IMPORTANT: this deliberately filters on the raw `s.status` column, NEVER
     * on the calculated `isEffectivelyActive()`/`getEffectiveStatus()` from the
     * business-unit/service status dependency rules. Those depend on today's
     * date and the parent business unit/legal entity's current state, so using
     * them here would make the collision rule float over time instead of being
     * a stable, persisted-data-only constraint — which is explicitly what this
     * validation is supposed to be.
     *
     * The overlap predicate treats a shared boundary (one service's end date
     * equal to another's start date) as an overlap (inclusive on both ends).
     *
     * @param \DateTimeInterface $start
     * @param \DateTimeInterface|null $end null means open-ended (no upper bound)
     * @param int|null $excludeId service id to exclude (used on update, to
     *     exclude the service being updated from colliding with itself)
     * @return Service[]
     */
    public function findOverlappingActive(
        BusinessUnit $businessUnit,
        \DateTimeInterface $start,
        ?\DateTimeInterface $end,
        ?int $excludeId = null,
    ): array {
        $qb = $this->createQueryBuilder('s')
            ->andWhere('s.businessUnit = :bu')
            ->andWhere('s.status = :status')
            ->andWhere('(:end IS NULL OR s.startDate <= :end)')
            ->andWhere('(s.endDate IS NULL OR s.endDate >= :start)')
            ->setParameter('bu', $businessUnit)
            ->setParameter('status', Status::ACTIVE)
            ->setParameter('start', $start)
            ->setParameter('end', $end);

        if ($excludeId !== null) {
            $qb->andWhere('s.id != :excludeId')
                ->setParameter('excludeId', $excludeId);
        }

        return $qb->getQuery()->getResult();
    }
}
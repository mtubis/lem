<?php

namespace App\Controller;

use App\Entity\BusinessUnit;
use App\Entity\Service;
use App\Enum\ServiceName;
use App\Enum\Status;
use App\Repository\BusinessUnitRepository;
use App\Repository\ServiceRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;
use Symfony\Component\Serializer\SerializerInterface;
use Symfony\Component\Validator\Validator\ValidatorInterface;

class ServiceController extends AbstractController
{
    use ValidationErrorResponseTrait;

    public function __construct(
        private readonly SerializerInterface $serializer,
        private readonly ValidatorInterface $validator,
        private readonly EntityManagerInterface $entityManager,
        private readonly ServiceRepository $repository,
        private readonly BusinessUnitRepository $businessUnitRepository,
    ) {
    }

    #[Route('/api/services', name: 'api_services_list', methods: ['GET'])]
    #[IsGranted(ResourceVoterPermissions::READ)]
    public function index(Request $request): JsonResponse
    {
        $businessUnitId = $request->query->get('businessUnit');
        if ($businessUnitId !== null) {
            $services = $this->repository->findByBusinessUnit((int) $businessUnitId);
        } else {
            $services = $this->repository->findBy([], ['id' => 'ASC']);
        }
        $json = $this->serializer->serialize($services, 'json', ['groups' => 'service:read']);
        return new JsonResponse($json, Response::HTTP_OK, [], true);
    }

    #[Route('/api/services/{id}', name: 'api_services_show', methods: ['GET'])]
    #[IsGranted(ResourceVoterPermissions::READ, subject: 'service')]
    public function show(Service $service): JsonResponse
    {
        $json = $this->serializer->serialize($service, 'json', ['groups' => 'service:read']);
        return new JsonResponse($json, Response::HTTP_OK, [], true);
    }

    #[Route('/api/services', name: 'api_services_create', methods: ['POST'])]
    #[IsGranted(ResourceVoterPermissions::CREATE)]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];
        $service = new Service();
        $this->applyPayload($service, $data);

        $violations = $this->validator->validate($service);
        if (count($violations) > 0) {
            return $this->validationErrors($violations);
        }

        if ($service->getEndDate() !== null && $service->getEndDate() < $service->getStartDate()) {
            return new JsonResponse(
                ['errors' => ['end_date' => 'End date must be greater than or equal to start date.']],
                Response::HTTP_BAD_REQUEST,
            );
        }

        if ($collision = $this->collisionError($service, null)) {
            return $collision;
        }

        $this->entityManager->persist($service);
        $this->entityManager->flush();

        $json = $this->serializer->serialize($service, 'json', ['groups' => 'service:read']);
        return new JsonResponse($json, Response::HTTP_CREATED, [], true);
    }

    #[Route('/api/services/{id}', name: 'api_services_update', methods: ['PUT'])]
    #[IsGranted(ResourceVoterPermissions::UPDATE, subject: 'service')]
    public function update(Service $service, Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];
        $this->applyPayload($service, $data);

        $violations = $this->validator->validate($service);
        if (count($violations) > 0) {
            return $this->validationErrors($violations);
        }

        if ($service->getEndDate() !== null && $service->getEndDate() < $service->getStartDate()) {
            return new JsonResponse(
                ['errors' => ['end_date' => 'End date must be greater than or equal to start date.']],
                Response::HTTP_BAD_REQUEST,
            );
        }

        if ($collision = $this->collisionError($service, $service->getId())) {
            return $collision;
        }

        $this->entityManager->flush();

        $json = $this->serializer->serialize($service, 'json', ['groups' => 'service:read']);
        return new JsonResponse($json, Response::HTTP_OK, [], true);
    }

    #[Route('/api/services/{id}', name: 'api_services_delete', methods: ['DELETE'])]
    #[IsGranted(ResourceVoterPermissions::DELETE, subject: 'service')]
    public function delete(Service $service): JsonResponse
    {
        $this->entityManager->remove($service);
        $this->entityManager->flush();
        return new JsonResponse(null, Response::HTTP_NO_CONTENT);
    }

    /**
     * Rejects overlapping ACTIVE services on the same business unit. Only
     * applies to services whose raw, persisted status is ACTIVE (see
     * ServiceRepository::findOverlappingActive() for why the calculated
     * effective status from the status-dependency rules must never be used
     * here) — an INACTIVE service is never blocked by, or blocks, an overlap.
     */
    private function collisionError(Service $service, ?int $excludeId): ?JsonResponse
    {
        if ($service->getStatus() !== Status::ACTIVE || $service->getBusinessUnit() === null) {
            return null;
        }

        $overlapping = $this->repository->findOverlappingActive(
            $service->getBusinessUnit(),
            $service->getStartDate(),
            $service->getEndDate(),
            $excludeId,
        );

        if (count($overlapping) > 0) {
            return new JsonResponse(
                ['errors' => ['start_date' => 'This business unit already has an active service with an overlapping date range.']],
                Response::HTTP_BAD_REQUEST,
            );
        }

        return null;
    }

    private function applyPayload(Service $service, array $data): void
    {
        if (array_key_exists('name', $data) && $data['name'] !== null) {
            $name = ServiceName::tryFrom((string) $data['name']);
            if ($name !== null) {
                $service->setName($name);
            }
        }
        if (array_key_exists('status', $data) && $data['status'] !== null) {
            $status = Status::tryFrom((string) $data['status']);
            if ($status !== null) {
                $service->setStatus($status);
            }
        }
        if (array_key_exists('start_date', $data)) {
            $service->setStartDate(new \DateTime($data['start_date']));
        }
        if (array_key_exists('end_date', $data)) {
            $service->setEndDate($data['end_date'] === null ? null : new \DateTime($data['end_date']));
        }
        if (array_key_exists('business_unit_id', $data)) {
            $businessUnit = $data['business_unit_id'] === null
                ? null
                : $this->businessUnitRepository->find((int) $data['business_unit_id']);
            $service->setBusinessUnit($businessUnit);
        }
    }
}
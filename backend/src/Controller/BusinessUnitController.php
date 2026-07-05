<?php

namespace App\Controller;

use App\Entity\BusinessUnit;
use App\Entity\LegalEntity;
use App\Enum\Status;
use App\Repository\BusinessUnitRepository;
use App\Repository\LegalEntityRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;
use Symfony\Component\Serializer\SerializerInterface;
use Symfony\Component\Validator\Validator\ValidatorInterface;

class BusinessUnitController extends AbstractController
{
    use ValidationErrorResponseTrait;

    public function __construct(
        private readonly SerializerInterface $serializer,
        private readonly ValidatorInterface $validator,
        private readonly EntityManagerInterface $entityManager,
        private readonly BusinessUnitRepository $repository,
        private readonly LegalEntityRepository $legalEntityRepository,
    ) {
    }

    #[Route('/api/business-units', name: 'api_business_units_list', methods: ['GET'])]
    #[IsGranted(ResourceVoterPermissions::READ)]
    public function index(Request $request): JsonResponse
    {
        $legalEntityId = $request->query->get('legalEntity');
        if ($legalEntityId !== null) {
            $units = $this->repository->findByLegalEntity((int) $legalEntityId);
        } else {
            $units = $this->repository->findBy([], ['id' => 'ASC']);
        }
        $json = $this->serializer->serialize($units, 'json', ['groups' => 'business_unit:read']);
        return new JsonResponse($json, Response::HTTP_OK, [], true);
    }

    #[Route('/api/business-units/{id}', name: 'api_business_units_show', methods: ['GET'])]
    #[IsGranted(ResourceVoterPermissions::READ, subject: 'unit')]
    public function show(BusinessUnit $unit): JsonResponse
    {
        $json = $this->serializer->serialize($unit, 'json', ['groups' => 'business_unit:read']);
        return new JsonResponse($json, Response::HTTP_OK, [], true);
    }

    #[Route('/api/business-units', name: 'api_business_units_create', methods: ['POST'])]
    #[IsGranted(ResourceVoterPermissions::CREATE)]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];
        $unit = new BusinessUnit();
        $this->applyPayload($unit, $data);

        $violations = $this->validator->validate($unit);
        if (count($violations) > 0) {
            return $this->validationErrors($violations);
        }

        $this->entityManager->persist($unit);
        $this->entityManager->flush();

        $json = $this->serializer->serialize($unit, 'json', ['groups' => 'business_unit:read']);
        return new JsonResponse($json, Response::HTTP_CREATED, [], true);
    }

    #[Route('/api/business-units/{id}', name: 'api_business_units_update', methods: ['PUT'])]
    #[IsGranted(ResourceVoterPermissions::UPDATE, subject: 'unit')]
    public function update(BusinessUnit $unit, Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];
        $this->applyPayload($unit, $data);

        $violations = $this->validator->validate($unit);
        if (count($violations) > 0) {
            return $this->validationErrors($violations);
        }

        $this->entityManager->flush();

        $json = $this->serializer->serialize($unit, 'json', ['groups' => 'business_unit:read']);
        return new JsonResponse($json, Response::HTTP_OK, [], true);
    }

    #[Route('/api/business-units/{id}', name: 'api_business_units_delete', methods: ['DELETE'])]
    #[IsGranted(ResourceVoterPermissions::DELETE, subject: 'unit')]
    public function delete(BusinessUnit $unit): JsonResponse
    {
        $this->entityManager->remove($unit);
        $this->entityManager->flush();
        return new JsonResponse(null, Response::HTTP_NO_CONTENT);
    }

    private function applyPayload(BusinessUnit $unit, array $data): void
    {
        if (array_key_exists('name', $data)) {
            $unit->setName((string) $data['name']);
        }
        if (array_key_exists('status', $data) && $data['status'] !== null) {
            $status = Status::tryFrom((string) $data['status']);
            if ($status !== null) {
                $unit->setStatus($status);
            }
        }
        if (array_key_exists('end_date', $data)) {
            $unit->setEndDate($data['end_date'] === null ? null : new \DateTime($data['end_date']));
        }
        if (array_key_exists('legal_entity_id', $data)) {
            $legalEntity = $data['legal_entity_id'] === null
                ? null
                : $this->legalEntityRepository->find((int) $data['legal_entity_id']);
            $unit->setLegalEntity($legalEntity);
        }
    }
}
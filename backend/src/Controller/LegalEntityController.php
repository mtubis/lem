<?php

namespace App\Controller;

use App\Entity\LegalEntity;
use App\Enum\Status;
use App\Repository\LegalEntityRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;
use Symfony\Component\Serializer\SerializerInterface;
use Symfony\Component\Validator\Validator\ValidatorInterface;

class LegalEntityController extends AbstractController
{
    use ValidationErrorResponseTrait;

    public function __construct(
        private readonly SerializerInterface $serializer,
        private readonly ValidatorInterface $validator,
        private readonly EntityManagerInterface $entityManager,
        private readonly LegalEntityRepository $repository,
    ) {
    }

    #[Route('/api/legal-entities', name: 'api_legal_entities_list', methods: ['GET'])]
    #[IsGranted(ResourceVoterPermissions::READ)]
    public function index(): JsonResponse
    {
        $entities = $this->repository->findBy([], ['id' => 'ASC']);
        $json = $this->serializer->serialize($entities, 'json', ['groups' => 'legal_entity:read']);
        return new JsonResponse($json, Response::HTTP_OK, [], true);
    }

    #[Route('/api/legal-entities/{id}', name: 'api_legal_entities_show', methods: ['GET'])]
    #[IsGranted(ResourceVoterPermissions::READ, subject: 'entity')]
    public function show(LegalEntity $entity): JsonResponse
    {
        $json = $this->serializer->serialize($entity, 'json', ['groups' => 'legal_entity:read']);
        return new JsonResponse($json, Response::HTTP_OK, [], true);
    }

    #[Route('/api/legal-entities', name: 'api_legal_entities_create', methods: ['POST'])]
    #[IsGranted(ResourceVoterPermissions::CREATE)]
    public function create(Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];
        $entity = new LegalEntity();
        $this->applyPayload($entity, $data);

        $violations = $this->validator->validate($entity);
        if (count($violations) > 0) {
            return $this->validationErrors($violations);
        }

        $this->entityManager->persist($entity);
        $this->entityManager->flush();

        $json = $this->serializer->serialize($entity, 'json', ['groups' => 'legal_entity:read']);
        return new JsonResponse($json, Response::HTTP_CREATED, [], true);
    }

    #[Route('/api/legal-entities/{id}', name: 'api_legal_entities_update', methods: ['PUT'])]
    #[IsGranted(ResourceVoterPermissions::UPDATE, subject: 'entity')]
    public function update(LegalEntity $entity, Request $request): JsonResponse
    {
        $data = json_decode($request->getContent(), true) ?? [];
        $this->applyPayload($entity, $data);

        $violations = $this->validator->validate($entity);
        if (count($violations) > 0) {
            return $this->validationErrors($violations);
        }

        $this->entityManager->flush();

        $json = $this->serializer->serialize($entity, 'json', ['groups' => 'legal_entity:read']);
        return new JsonResponse($json, Response::HTTP_OK, [], true);
    }

    #[Route('/api/legal-entities/{id}', name: 'api_legal_entities_delete', methods: ['DELETE'])]
    #[IsGranted(ResourceVoterPermissions::DELETE, subject: 'entity')]
    public function delete(LegalEntity $entity): JsonResponse
    {
        $this->entityManager->remove($entity);
        $this->entityManager->flush();
        return new JsonResponse(null, Response::HTTP_NO_CONTENT);
    }

    private function applyPayload(LegalEntity $entity, array $data): void
    {
        if (array_key_exists('name', $data)) {
            $entity->setName((string) $data['name']);
        }
        if (array_key_exists('status', $data) && $data['status'] !== null) {
            $status = Status::tryFrom((string) $data['status']);
            if ($status !== null) {
                $entity->setStatus($status);
            }
        }
    }
}
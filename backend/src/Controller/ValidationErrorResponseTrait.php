<?php

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Validator\ConstraintViolationList;

trait ValidationErrorResponseTrait
{
    private function validationErrors(ConstraintViolationList $violations): JsonResponse
    {
        $errors = [];
        foreach ($violations as $violation) {
            $field = $violation->getPropertyPath();
            $errors[$field] = ($errors[$field] ?? '') . ($errors[$field] ?? '' ? ' ' : '') . $violation->getMessage();
        }
        return new JsonResponse(['errors' => $errors], Response::HTTP_BAD_REQUEST);
    }
}
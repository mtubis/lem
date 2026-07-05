<?php

namespace App\EventListener;

use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Security\Core\Authentication\Token\Storage\TokenStorageInterface;
use Symfony\Component\Security\Core\Exception\AccessDeniedException;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Core\Exception\InsufficientAuthenticationException;

class JsonExceptionSubscriber implements EventSubscriberInterface
{
    public function __construct(
        private readonly TokenStorageInterface $tokenStorage,
    ) {
    }

    public static function getSubscribedEvents(): array
    {
        return [KernelEvents::EXCEPTION => ['onException', 100]];
    }

    public function onException(ExceptionEvent $event): void
    {
        $request = $event->getRequest();
        $path = $request->getPathInfo();
        if (!str_starts_with($path, '/api')) {
            return;
        }

        $exception = $event->getThrowable();
        $status = 500;

        if ($exception instanceof HttpExceptionInterface) {
            $status = $exception->getStatusCode();
        } elseif ($exception instanceof InsufficientAuthenticationException) {
            $status = 401;
        } elseif ($exception instanceof AuthenticationException) {
            $status = 401;
        } elseif ($exception instanceof AccessDeniedException) {
            // If the user is not authenticated at all, treat as 401.
            $token = $this->tokenStorage->getToken();
            $user = $token?->getUser();
            if ($user === null) {
                $status = 401;
            } else {
                $status = 403;
            }
        }

        $message = $exception->getMessage();
        if ($exception instanceof InsufficientAuthenticationException) {
            $status = 401;
            $message = 'Full authentication is required to access this resource.';
        } elseif ($status === 401) {
            $message = 'Full authentication is required to access this resource.';
        } elseif ($status === 403) {
            $message = 'Access denied.';
        } elseif ($status === 404) {
            $message = 'Resource not found.';
        }

        $event->setResponse(new JsonResponse(['error' => $message], $status));
    }
}
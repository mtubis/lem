<?php

namespace App\Security;

use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;
use Symfony\Component\Security\Core\Role\RoleHierarchyInterface;

/**
 * Generic voter that grants write based on role hierarchy:
 *  - VIEWER           (ROLE_VIEWER):           read only
 *  - EDITOR           (ROLE_EDITOR):           read + create + update
 *  - ADMIN            (ROLE_ADMIN):            read + create + update + delete
 *  - SERVICE_MANAGER  (ROLE_SERVICE_MANAGER):  read everywhere + full CRUD, but only on Service routes
 */
class ResourceVoter extends Voter
{
    public const READ = 'read';
    public const CREATE = 'create';
    public const UPDATE = 'update';
    public const DELETE = 'delete';

    private const SERVICE_ROUTE_PREFIX = 'api_services_';

    public function __construct(
        private readonly RoleHierarchyInterface $roleHierarchy,
        private readonly RequestStack $requestStack,
    ) {
    }

    protected function supports(string $attribute, mixed $subject): bool
    {
        return in_array($attribute, [self::READ, self::CREATE, self::UPDATE, self::DELETE], true);
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token): bool
    {
        // Resolve the role hierarchy so ROLE_ADMIN implicitly has ROLE_EDITOR and ROLE_VIEWER.
        $roles = $this->roleHierarchy->getReachableRoleNames($token->getRoleNames());

        if ($attribute === self::READ) {
            return in_array('ROLE_VIEWER', $roles, true);
        }

        if ($attribute === self::CREATE || $attribute === self::UPDATE) {
            return in_array('ROLE_EDITOR', $roles, true)
                || ($this->isServiceManager($roles) && $this->isServiceRoute());
        }

        if ($attribute === self::DELETE) {
            return in_array('ROLE_ADMIN', $roles, true)
                || ($this->isServiceManager($roles) && $this->isServiceRoute());
        }

        return false;
    }

    private function isServiceManager(array $roles): bool
    {
        return in_array('ROLE_SERVICE_MANAGER', $roles, true);
    }

    /**
     * create() and index() actions never pass a $subject to #[IsGranted], so entity-type
     * checks can't distinguish them. Route names are consistently prefixed per resource
     * (api_services_*, api_business_units_*, api_legal_entities_*), so use that instead.
     */
    private function isServiceRoute(): bool
    {
        $route = $this->requestStack->getCurrentRequest()?->attributes->get('_route');

        return is_string($route) && str_starts_with($route, self::SERVICE_ROUTE_PREFIX);
    }
}
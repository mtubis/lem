<?php

namespace App\Security;

use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;
use Symfony\Component\Security\Core\Role\RoleHierarchyInterface;

/**
 * Generic voter that grants write based on role hierarchy:
 *  - VIEWER  (ROLE_VIEWER):  read only
 *  - EDITOR  (ROLE_EDITOR):  read + create + update
 *  - ADMIN   (ROLE_ADMIN):   read + create + update + delete
 */
class ResourceVoter extends Voter
{
    public const READ = 'read';
    public const CREATE = 'create';
    public const UPDATE = 'update';
    public const DELETE = 'delete';

    public function __construct(
        private readonly RoleHierarchyInterface $roleHierarchy,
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
            return in_array('ROLE_EDITOR', $roles, true);
        }

        if ($attribute === self::DELETE) {
            return in_array('ROLE_ADMIN', $roles, true);
        }

        return false;
    }
}
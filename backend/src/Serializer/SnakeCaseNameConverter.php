<?php

namespace App\Serializer;

use Symfony\Component\Serializer\NameConverter\NameConverterInterface;

class SnakeCaseNameConverter implements NameConverterInterface
{
    public function normalize(string $propertyName): string
    {
        return strtolower(preg_replace('/[A-Z]/', '_$0', lcfirst($propertyName)));
    }

    public function denormalize(string $propertyName): string
    {
        return lcfirst(str_replace(' ', '', ucwords(str_replace('_', ' ', $propertyName))));
    }
}
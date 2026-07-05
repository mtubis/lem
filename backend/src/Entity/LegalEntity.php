<?php

namespace App\Entity;

use App\Enum\Status;
use App\Repository\LegalEntityRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Serializer\Annotation\Ignore;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity(repositoryClass: LegalEntityRepository::class)]
#[ORM\Table(name: 'legal_entities')]
class LegalEntity
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(type: 'integer')]
    #[Groups(['legal_entity:read'])]
    private ?int $id = null;

    #[ORM\Column(type: 'string', length: 255)]
    #[Assert\NotBlank]
    #[Groups(['legal_entity:read'])]
    private ?string $name = null;

    #[ORM\Column(type: 'string', length: 20, enumType: Status::class)]
    #[Groups(['legal_entity:read'])]
    private Status $status = Status::ACTIVE;

    #[ORM\OneToMany(mappedBy: 'legalEntity', targetEntity: BusinessUnit::class, cascade: ['remove'], orphanRemoval: true)]
    #[Ignore]
    private Collection $businessUnits;

    public function __construct()
    {
        $this->businessUnits = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getName(): ?string
    {
        return $this->name;
    }

    public function setName(string $name): static
    {
        $this->name = $name;
        return $this;
    }

    public function getStatus(): Status
    {
        return $this->status;
    }

    public function setStatus(Status $status): static
    {
        $this->status = $status;
        return $this;
    }

    public function getBusinessUnits(): Collection
    {
        return $this->businessUnits;
    }
}
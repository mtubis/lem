<?php

namespace App\Entity;

use App\Enum\ServiceName;
use App\Enum\Status;
use App\Repository\ServiceRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Serializer\Annotation\SerializedName;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity(repositoryClass: ServiceRepository::class)]
#[ORM\Table(name: 'services')]
class Service
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(type: 'integer')]
    #[Groups(['service:read'])]
    private ?int $id = null;

    #[ORM\Column(type: 'string', length: 30, enumType: ServiceName::class)]
    #[Assert\NotNull]
    #[Groups(['service:read'])]
    private ?ServiceName $name = null;

    #[ORM\Column(type: 'date')]
    #[Assert\NotNull]
    #[Assert\Type(\DateTimeInterface::class)]
    private ?\DateTimeInterface $startDate = null;

    #[ORM\Column(type: 'date', nullable: true)]
    #[Assert\Type(\DateTimeInterface::class, groups: ['Default'])]
    private ?\DateTimeInterface $endDate = null;

    #[ORM\Column(type: 'string', length: 20, enumType: Status::class)]
    #[Groups(['service:read'])]
    private Status $status = Status::ACTIVE;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull]
    private ?BusinessUnit $businessUnit = null;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getName(): ?ServiceName
    {
        return $this->name;
    }

    public function setName(ServiceName $name): static
    {
        $this->name = $name;
        return $this;
    }

    public function getStartDate(): ?\DateTimeInterface
    {
        return $this->startDate;
    }

    public function setStartDate(\DateTimeInterface $startDate): static
    {
        $this->startDate = $startDate;
        return $this;
    }

    public function getEndDate(): ?\DateTimeInterface
    {
        return $this->endDate;
    }

    public function setEndDate(?\DateTimeInterface $endDate): static
    {
        $this->endDate = $endDate;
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

    public function getBusinessUnit(): ?BusinessUnit
    {
        return $this->businessUnit;
    }

    public function setBusinessUnit(?BusinessUnit $businessUnit): static
    {
        $this->businessUnit = $businessUnit;
        return $this;
    }

    #[Groups(['service:read'])]
    #[SerializedName('start_date')]
    public function getStartDateFormatted(): ?string
    {
        return $this->startDate?->format('Y-m-d');
    }

    #[Groups(['service:read'])]
    #[SerializedName('end_date')]
    public function getEndDateFormatted(): ?string
    {
        return $this->endDate?->format('Y-m-d');
    }

    #[Groups(['service:read'])]
    #[SerializedName('business_unit')]
    public function getBusinessUnitRef(): ?array
    {
        if ($this->businessUnit === null) {
            return null;
        }
        return [
            'id' => $this->businessUnit->getId(),
            'name' => $this->businessUnit->getName(),
        ];
    }
}
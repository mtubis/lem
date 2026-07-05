<?php

namespace App\Entity;

use App\Enum\Status;
use App\Repository\BusinessUnitRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Annotation\Groups;
use Symfony\Component\Serializer\Annotation\SerializedName;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity(repositoryClass: BusinessUnitRepository::class)]
#[ORM\Table(name: 'business_units')]
class BusinessUnit
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(type: 'integer')]
    #[Groups(['business_unit:read'])]
    private ?int $id = null;

    #[ORM\ManyToOne(inversedBy: 'businessUnits')]
    #[ORM\JoinColumn(nullable: false)]
    #[Assert\NotNull]
    private ?LegalEntity $legalEntity = null;

    #[ORM\Column(type: 'string', length: 255)]
    #[Assert\NotBlank]
    #[Groups(['business_unit:read'])]
    private ?string $name = null;

    #[ORM\Column(type: 'string', length: 20, enumType: Status::class)]
    #[Groups(['business_unit:read'])]
    private Status $status = Status::ACTIVE;

    #[ORM\Column(type: 'date', nullable: true)]
    #[Assert\Type(\DateTimeInterface::class)]
    private ?\DateTimeInterface $endDate = null;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getLegalEntity(): ?LegalEntity
    {
        return $this->legalEntity;
    }

    public function setLegalEntity(?LegalEntity $legalEntity): static
    {
        $this->legalEntity = $legalEntity;
        return $this;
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

    public function getEndDate(): ?\DateTimeInterface
    {
        return $this->endDate;
    }

    public function setEndDate(?\DateTimeInterface $endDate): static
    {
        $this->endDate = $endDate;
        return $this;
    }

    /**
     * Formatted "Y-m-d" end date for serialization.
     */
    #[Groups(['business_unit:read'])]
    #[SerializedName('end_date')]
    public function getEndDateFormatted(): ?string
    {
        return $this->endDate?->format('Y-m-d');
    }

    /**
     * Embedded parent reference for serialization.
     */
    #[Groups(['business_unit:read'])]
    #[SerializedName('legal_entity')]
    public function getLegalEntityRef(): ?array
    {
        if ($this->legalEntity === null) {
            return null;
        }
        return [
            'id' => $this->legalEntity->getId(),
            'name' => $this->legalEntity->getName(),
        ];
    }
}
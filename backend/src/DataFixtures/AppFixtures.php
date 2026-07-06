<?php

namespace App\DataFixtures;

use App\Entity\BusinessUnit;
use App\Entity\LegalEntity;
use App\Entity\Service;
use App\Entity\User;
use App\Enum\ServiceName;
use App\Enum\Status;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Common\DataFixtures\FixtureInterface;
use Doctrine\Persistence\ObjectManager;
use Faker\Factory;
use Faker\Generator;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

class AppFixtures extends Fixture implements FixtureInterface
{
    private Generator $faker;

    public function __construct(
        private readonly UserPasswordHasherInterface $passwordHasher,
    ) {
        $this->faker = Factory::create();
    }

    public function load(ObjectManager $manager): void
    {
        $this->loadUsers($manager);
        $this->loadLegalEntities($manager);
        $manager->flush();
    }

    private function loadUsers(ObjectManager $manager): void
    {
        $users = [
            ['admin@example.com', ['ROLE_ADMIN']],
            ['editor@example.com', ['ROLE_EDITOR']],
            ['viewer@example.com', ['ROLE_VIEWER']],
            ['servicemanager@example.com', ['ROLE_SERVICE_MANAGER']],
        ];

        foreach ($users as [$email, $roles]) {
            $user = (new User())
                ->setEmail($email)
                ->setRoles($roles)
                ->setPassword($this->passwordHasher->hashPassword(new User(), 'password123'));
            $manager->persist($user);
        }
    }

    private function loadLegalEntities(ObjectManager $manager): void
    {
        $legalEntities = [];
        for ($i = 0; $i < 10; $i++) {
            $le = (new LegalEntity())
                ->setName($this->faker->company() . ' Holdings')
                ->setStatus($this->faker->randomElement(Status::cases()));
            $manager->persist($le);
            $legalEntities[] = $le;
        }
        $manager->flush();

        $businessUnits = [];
        foreach ($legalEntities as $le) {
            $count = $this->faker->numberBetween(2, 4);
            for ($j = 0; $j < $count; $j++) {
                $endDate = $this->faker->boolean(40)
                    ? $this->faker->dateTimeBetween('+30 days', '+3 years')
                    : null;
                $bu = (new BusinessUnit())
                    ->setLegalEntity($le)
                    ->setName($this->faker->company() . ' Unit')
                    ->setStatus($this->faker->randomElement(Status::cases()))
                    ->setEndDate($endDate);
                $manager->persist($bu);
                $businessUnits[] = $bu;
            }
        }
        $manager->flush();

        foreach ($businessUnits as $bu) {
            $count = $this->faker->numberBetween(2, 5);
            for ($k = 0; $k < $count; $k++) {
                $startDate = $this->faker->dateTimeBetween('-2 years', 'now');
                $endDate = $this->faker->boolean(50)
                    ? $this->faker->dateTimeBetween($startDate, '+2 years')
                    : null;
                $service = (new Service())
                    ->setName($this->faker->randomElement(ServiceName::cases()))
                    ->setStartDate($startDate)
                    ->setEndDate($endDate)
                    ->setStatus($this->faker->randomElement(Status::cases()))
                    ->setBusinessUnit($bu);
                $manager->persist($service);
            }
        }
    }
}
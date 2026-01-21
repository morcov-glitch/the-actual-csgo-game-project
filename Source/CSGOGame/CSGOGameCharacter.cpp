#include "CSGOGameCharacter.h"
#include "Engine/World.h"
#include "DrawDebugHelpers.h"

ACSGOGameCharacter::ACSGOGameCharacter()
{
	PrimaryActorTick.bCanEverTick = true;
}

void ACSGOGameCharacter::BeginPlay()
{
	Super::BeginPlay();
}

void ACSGOGameCharacter::Tick(float DeltaTime)
{
	Super::Tick(DeltaTime);
}

void ACSGOGameCharacter::SetupPlayerInputComponent(UInputComponent* PlayerInputComponent)
{
	Super::SetupPlayerInputComponent(PlayerInputComponent);
}

void ACSGOGameCharacter::Fire()
{
	if (Ammo > 0)
	{
		Ammo--;
		PerformLineTrace();
		UE_LOG(LogTemp, Warning, TEXT("Weapon Fired! Ammo left: %d"), Ammo);
	}
	else
	{
		UE_LOG(LogTemp, Warning, TEXT("Out of Ammo! Needs Reload."));
	}
}

void ACSGOGameCharacter::Reload()
{
	Ammo = 30; // Simply refill for now
	UE_LOG(LogTemp, Warning, TEXT("Reloaded."));
}

void ACSGOGameCharacter::PerformLineTrace()
{
	FVector Start = GetPawnViewLocation();
	FVector ForwardVector = GetViewRotation().Vector();
	FVector End = Start + (ForwardVector * 10000.0f); // 100 meters range

	FHitResult Hit;
	FCollisionQueryParams Params;
	Params.AddIgnoredActor(this);

	if (GetWorld()->LineTraceSingleByChannel(Hit, Start, End, ECC_Visibility, Params))
	{
		// Hit something!
		DrawDebugSphere(GetWorld(), Hit.ImpactPoint, 10.0f, 12, FColor::Red, false, 2.0f);
		
		if (AActor* HitActor = Hit.GetActor())
		{
			UE_LOG(LogTemp, Warning, TEXT("Hit Actor: %s"), *HitActor->GetName());
		}
	}
}

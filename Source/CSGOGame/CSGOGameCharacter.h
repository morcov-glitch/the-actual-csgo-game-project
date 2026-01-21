#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "CSGOGameCharacter.generated.h"

UCLASS()
class CSGOGAME_API ACSGOGameCharacter : public ACharacter
{
	GENERATED_BODY()

public:
	ACSGOGameCharacter();

protected:
	virtual void BeginPlay() override;

public:	
	virtual void Tick(float DeltaTime) override;
	virtual void SetupPlayerInputComponent(class UInputComponent* PlayerInputComponent) override;

	// --- Gameplay Variables ---
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stats")
	float Health = 100.0f;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Stats")
	int32 Ammo = 30;

	// --- Combat ---
	UFUNCTION(BlueprintCallable, Category = "Combat")
	void Fire();

	UFUNCTION(BlueprintCallable, Category = "Combat")
	void Reload();

private:
	void PerformLineTrace();
};

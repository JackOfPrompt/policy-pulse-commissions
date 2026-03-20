import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import StepOrgDetails from './StepOrgDetails';
import StepOrgSettings from './StepOrgSettings';
import StepDepartments from './StepDepartments';
import StepAddFirstAdmin from './StepAddFirstAdmin';
import StepComplete from './StepComplete';

const STEPS = [
  { title: 'Company Details', description: 'Basic organization info' },
  { title: 'Work Policy', description: 'Set working hours & rules' },
  { title: 'Departments', description: 'Organize your teams' },
  { title: 'First Employee', description: 'Create your profile' },
  { title: 'Ready!', description: 'Start using WorkNest' },
];

const OnboardingWizard: React.FC = () => {
  const navigate = useNavigate();
  const { org, user } = useAuth();
  const [currentStep, setCurrentStep] = useState(() => {
    return parseInt(localStorage.getItem('onboarding_step') || '1');
  });

  useEffect(() => {
    localStorage.setItem('onboarding_step', currentStep.toString());
  }, [currentStep]);

  const handleNext = () => {
    if (currentStep < 5) setCurrentStep((s) => s + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep((s) => s - 1);
  };

  const handleFinish = () => {
    localStorage.removeItem('onboarding_step');
    navigate('/dashboard');
  };

  if (!org || !user) return null;

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <StepOrgDetails org={org} onNext={handleNext} />;
      case 2:
        return <StepOrgSettings orgId={org.id} onNext={handleNext} onBack={handleBack} />;
      case 3:
        return <StepDepartments orgId={org.id} onNext={handleNext} onBack={handleBack} />;
      case 4:
        return <StepAddFirstAdmin org={org} user={user} onNext={handleNext} onBack={handleBack} />;
      case 5:
        return <StepComplete orgId={org.id} onFinish={handleFinish} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-primary-light">
      {/* Top bar */}
      <div className="border-b border-border bg-card px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary font-display font-bold text-sm text-primary-foreground">
            W
          </div>
          <span className="font-display text-lg font-bold text-foreground">WorkNest</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="border-b border-border bg-card px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          {STEPS.map((step, i) => {
            const stepNum = i + 1;
            const isCompleted = stepNum < currentStep;
            const isCurrent = stepNum === currentStep;
            return (
              <React.Fragment key={i}>
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors',
                      isCompleted && 'bg-success text-success-foreground',
                      isCurrent && 'bg-primary text-primary-foreground',
                      !isCompleted && !isCurrent && 'bg-muted text-muted-foreground'
                    )}
                  >
                    {isCompleted ? <Check className="h-4 w-4" /> : stepNum}
                  </div>
                  <span
                    className={cn(
                      'hidden text-sm font-medium sm:inline',
                      isCurrent ? 'text-foreground' : 'text-muted-foreground'
                    )}
                  >
                    {step.title}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={cn(
                      'mx-2 h-0.5 flex-1',
                      stepNum < currentStep ? 'bg-success' : 'bg-border'
                    )}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-5xl px-6 py-8">
        <div className="flex gap-8">
          {/* Left step list */}
          <div className="hidden w-72 shrink-0 lg:block">
            <div className="space-y-2">
              {STEPS.map((step, i) => {
                const stepNum = i + 1;
                const isCompleted = stepNum < currentStep;
                const isCurrent = stepNum === currentStep;
                return (
                  <div
                    key={i}
                    className={cn(
                      'rounded-lg p-3 transition-colors',
                      isCurrent && 'bg-card border border-primary/20 shadow-sm',
                      !isCurrent && 'opacity-60'
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {isCompleted && <Check className="h-4 w-4 text-success" />}
                      <span className={cn('text-sm font-medium', isCurrent && 'text-primary')}>
                        {step.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{step.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right content area */}
          <div className="flex-1">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              {renderStep()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingWizard;

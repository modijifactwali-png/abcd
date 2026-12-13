import { ArrowRight, Sparkles } from 'lucide-react';
import { useRouter } from '../lib/router';
import { setToolHandoff } from '../lib/toolHandoff';

export interface NextStepTarget {
  label: string;
  path: string;
}

interface NextStepChainProps {
  fromTool: string;
  getFile: () => File | null;
  targets: NextStepTarget[];
}

export function NextStepChain({ fromTool, getFile, targets }: NextStepChainProps) {
  const { navigate } = useRouter();

  const handleContinue = (target: NextStepTarget) => {
    const file = getFile();
    if (!file) return;
    setToolHandoff(file, fromTool, target.path);
    navigate(target.path);
  };

  return (
    <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
          <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
          Continue with this file — Zero re-upload
        </p>
        <span className="text-[11px] text-[#64748B]">
          Opens directly in the next tool locally
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {targets.map((target) => (
          <button
            key={target.path}
            type="button"
            onClick={() => handleContinue(target)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] shadow-2xs transition-colors hover:border-[#2563EB] hover:bg-blue-50/60 hover:text-[#1D4ED8] cursor-pointer"
          >
            <span>{target.label}</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

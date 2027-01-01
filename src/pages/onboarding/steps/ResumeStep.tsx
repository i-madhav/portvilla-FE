import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Button, Icon, Notice } from '@shared-components/ui';
import { useUploadResume } from '@api-hooks/profile/useProfileHooks';
import { StepActions } from '../components/StepActions';
import { StepForm, type StepProps } from '../components/StepForm';
import { StepHeader } from '../components/StepHeader';
import { mergeResume, type OnboardingData } from '../lib/onboardingData';

const MAX_MB = 5; // must match resumeUploadConfig on the server

type Found = NonNullable<OnboardingData['fromResume']>;

/** The latest file picked here. The result itself lives in `data.fromResume`. */
type Attempt =
  | { file: File; status: 'reading' | 'read' | 'unreadable' }
  | { file: File; status: 'failed'; message: string };

function fileProblem(file: File): string | null {
  if (file.type !== 'application/pdf') return `${file.name} isn’t a PDF. Choose a PDF file.`;
  if (file.size === 0) return `${file.name} is empty. Choose another PDF.`;
  if (file.size > MAX_MB * 1024 * 1024) return `${file.name} is over ${MAX_MB} MB. Export a smaller PDF and choose that.`;
  return null;
}

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

function describeFound({ timeline, capabilities, works }: Found): string | null {
  const parts = [
    timeline && count(timeline, 'experience entry', 'experience entries'),
    capabilities && count(capabilities, 'skill', 'skills'),
    works && count(works, 'project', 'projects'),
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return new Intl.ListFormat('en-GB').format(parts as string[]);
}

/** A file dropped beside the zone would otherwise replace the page with the PDF. */
function useBlockStrayDrops() {
  useEffect(() => {
    const block = (event: globalThis.DragEvent) => {
      // The zone has already claimed its own drag.
      if (event.defaultPrevented || !event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'none';
    };
    window.addEventListener('dragover', block);
    window.addEventListener('drop', block);
    return () => {
      window.removeEventListener('dragover', block);
      window.removeEventListener('drop', block);
    };
  }, []);
}

/** Proof the page is alive, also where reduced motion stops the spinner. */
function Elapsed() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return <p className="pv-small" aria-hidden="true">{seconds} s so far</p>;
}

/** Upload a PDF to have the next steps filled in, or skip and type them. */
export function ResumeStep({ flow }: StepProps) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [rejected, setRejected] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const upload = useUploadResume();
  useBlockStrayDrops();

  const found = flow.data.fromResume;
  const reading = attempt?.status === 'reading';

  const read = async (file: File) => {
    const problem = fileProblem(file);
    setRejected(problem);
    if (problem) return;
    setAttempt({ file, status: 'reading' });
    // The button that was pressed is about to go: keep focus where the news appears.
    zoneRef.current?.focus();
    try {
      const { suggestions } = await upload.mutateAsync(file);
      if (suggestions) {
        flow.applyResume(suggestions);
        // A replacement only adds what was missing, so keep counting what the earlier file added.
        const added = mergeResume(flow.data, suggestions).fromResume;
        if (found && added) {
          flow.patch({
            fromResume: {
              capabilities: found.capabilities + added.capabilities,
              timeline: found.timeline + added.timeline,
              works: found.works + added.works,
            },
          });
        }
      } else if (!found) {
        flow.patch({ fromResume: { capabilities: 0, timeline: 0, works: 0 } });
      }
      setAttempt({ file, status: suggestions ? 'read' : 'unreadable' });
    } catch (error) {
      setAttempt({ file, status: 'failed', message: error instanceof Error ? error.message : 'The upload didn’t finish.' });
    }
  };

  const take = (files: FileList | null) => {
    const file = files?.[0];
    if (file && !reading) void read(file);
  };

  const onDrag = (event: DragEvent) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = reading ? 'none' : 'copy';
    setDragging(!reading);
  };

  const choose = (label: string) => (
    <Button size="lg" icon="upload" onClick={() => inputRef.current?.click()}>{label}</Button>
  );

  const summary = found ? describeFound(found) : null;

  const content = () => {
    if (attempt?.status === 'reading') {
      return (
        <div className="pv-dropzone-busy">
          <Icon name="refresh" size="lg" className="pv-btn-spin" />
          <p className="pv-h3" role="status">Reading your résumé</p>
          <p className="pv-small pv-resume-name">{attempt.file.name}</p>
          <Elapsed />
        </div>
      );
    }
    if (attempt?.status === 'failed') {
      return (
        <>
          <Notice tone="error">Couldn’t read your résumé. {attempt.message}</Notice>
          <p className="pv-small pv-resume-name">{attempt.file.name}</p>
          {found ? <p className="pv-small">What was filled in before is still there.</p> : null}
          <div className="pv-resume-choices">
            <Button size="lg" icon="refresh" onClick={() => void read(attempt.file)}>Try again</Button>
            {choose('Choose another file')}
          </div>
        </>
      );
    }
    if (found) {
      return (
        <>
          <span className="pv-state-icon" data-tone="accent" aria-hidden="true">
            <Icon name={summary ? 'check' : 'file'} size="lg" />
          </span>
          <div className="pv-resume-result" role="status">
            <p className="pv-h3">{summary ? 'Your résumé is read' : 'Your résumé is saved'}</p>
            <p className="pv-body">
              {summary
                ? `Added ${summary}. You’ll check each on the next steps.`
                : 'We found no experience, skills or work to add. You can add them by hand on the next steps.'}
            </p>
            {attempt?.status === 'unreadable' ? (
              <p className="pv-body">
                {attempt.file.name} is saved, but nothing in it could be read. Scanned or picture-only PDFs often cause this.
              </p>
            ) : attempt ? <p className="pv-small pv-resume-name">{attempt.file.name}</p> : null}
          </div>
          {choose('Replace file')}
        </>
      );
    }
    return (
      <>
        <span className="pv-state-icon" aria-hidden="true"><Icon name="upload" size="lg" /></span>
        <p className="pv-h3">Drop your résumé here</p>
        <p className="pv-small">PDF, up to {MAX_MB} MB</p>
        {choose('Choose PDF')}
      </>
    );
  };

  return (
    <StepForm flow={flow}>
      <StepHeader
        title="Start from your résumé"
        subtitle="Upload a PDF and we fill in your experience, skills and work for you to check. Nothing you typed is overwritten."
      />

      <div
        ref={zoneRef}
        tabIndex={-1}
        className="pv-dropzone pv-focusable"
        data-active={dragging}
        onDragEnter={onDrag}
        onDragOver={onDrag}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          take(event.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          aria-label="Résumé PDF"
          hidden
          onChange={(event) => {
            take(event.target.files);
            event.target.value = ''; // so the same file can be picked again
          }}
        />
        {content()}
      </div>

      {rejected ? <Notice tone="error">{rejected}</Notice> : null}

      <p className="pv-small">The text of your résumé is saved to your profile and sent to an AI model to read it.</p>

      {/* "Skip" would be the wrong word over a spinner. */}
      <StepActions flow={flow} allowFinish waiting={reading} label={reading ? 'Continue' : undefined} />
    </StepForm>
  );
}

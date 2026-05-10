import { useEffect, useRef, useState } from 'react';
import { Plus, X, GripVertical, Cloud, CloudOff, Loader2, Download, AlertCircle } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { useUserData } from '../auth/useUserData';
import { downloadRoadmapPdf } from '../utils/downloadRoadmapPdf';

interface Course {
  id: string;
  code: string;
  name: string;
  units: number;
  category: 'GE' | 'Major Prep' | 'Elective';
  type: 'ASSIST' | 'CalGETC' | 'Regular';
  /** Course codes that must be completed in an earlier semester. */
  prerequisites?: string[];
}

interface Semester {
  id: string;
  name: string;
  courses: Course[];
}

const AVAILABLE_COURSES: Course[] = [
  { id: '1', code: 'ENGL 1A', name: 'English Composition', units: 3, category: 'GE', type: 'CalGETC' },
  { id: '2', code: 'ENGL 1B', name: 'Critical Thinking', units: 3, category: 'GE', type: 'CalGETC', prerequisites: ['ENGL 1A'] },
  { id: '3', code: 'MATH 3A', name: 'Calculus I', units: 5, category: 'Major Prep', type: 'ASSIST' },
  { id: '4', code: 'MATH 3B', name: 'Calculus II', units: 5, category: 'Major Prep', type: 'ASSIST', prerequisites: ['MATH 3A'] },
  { id: '5', code: 'CS 1A', name: 'Intro to Programming', units: 4, category: 'Major Prep', type: 'ASSIST' },
  { id: '6', code: 'CS 2A', name: 'Data Structures', units: 4, category: 'Major Prep', type: 'ASSIST', prerequisites: ['CS 1A'] },
  { id: '7', code: 'PHYS 4A', name: 'Physics I', units: 5, category: 'Major Prep', type: 'ASSIST', prerequisites: ['MATH 3A'] },
  { id: '8', code: 'HIST 17A', name: 'US History I', units: 3, category: 'GE', type: 'CalGETC' },
  { id: '9', code: 'PSYCH 1', name: 'Introduction to Psychology', units: 3, category: 'GE', type: 'CalGETC' },
  { id: '10', code: 'ART 1A', name: 'Art History', units: 3, category: 'GE', type: 'Regular' },
];

const DEFAULT_SEMESTERS: Semester[] = [
  { id: '1', name: 'Fall 2026', courses: [] },
  { id: '2', name: 'Spring 2027', courses: [] },
  { id: '3', name: 'Fall 2027', courses: [] },
  { id: '4', name: 'Spring 2028', courses: [] },
];

type SaveStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'offline' | 'error';

/** Set of course codes that already appear anywhere on the roadmap. */
function getPlacedCourseCodes(semesters: Semester[]): Set<string> {
  const codes = new Set<string>();
  for (const sem of semesters) for (const c of sem.courses) codes.add(c.code);
  return codes;
}

/** Set of course codes that appear in semesters strictly earlier than `semesterIndex`. */
function getEarlierCourseCodes(semesters: Semester[], semesterIndex: number): Set<string> {
  const codes = new Set<string>();
  for (let i = 0; i < semesterIndex; i++) {
    for (const c of semesters[i].courses) codes.add(c.code);
  }
  return codes;
}

/** Returns the list of prerequisite codes that are NOT satisfied by `earlier`. */
function missingPrereqs(course: Course, earlier: Set<string>): string[] {
  return (course.prerequisites ?? []).filter((p) => !earlier.has(p));
}

function SaveIndicator({ status, signedIn }: { status: SaveStatus; signedIn: boolean }) {
  if (status === 'loading')
    return (
      <span className="flex items-center gap-1 text-xs text-gray-500">
        <Loader2 className="w-3 h-3 animate-spin" /> Loading…
      </span>
    );
  if (status === 'saving')
    return (
      <span className="flex items-center gap-1 text-xs text-gray-500">
        <Loader2 className="w-3 h-3 animate-spin" /> Saving…
      </span>
    );
  if (status === 'saved')
    return (
      <span className="flex items-center gap-1 text-xs text-green-600">
        <Cloud className="w-3 h-3" /> Saved to your account
      </span>
    );
  if (status === 'error')
    return (
      <span className="flex items-center gap-1 text-xs text-red-600">
        <CloudOff className="w-3 h-3" /> Save failed
      </span>
    );
  if (!signedIn)
    return (
      <span className="flex items-center gap-1 text-xs text-gray-500">
        <CloudOff className="w-3 h-3" /> Log in to save your plan
      </span>
    );
  return null;
}

export function RoadmapPlanner() {
  const { user, loading: authLoading } = useAuth();
  const { loadRoadmap, saveRoadmap } = useUserData();
  const isSignedIn = Boolean(user);

  const [semesters, setSemesters] = useState<Semester[]>(DEFAULT_SEMESTERS);
  const [showCourseSelector, setShowCourseSelector] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  // Per-semester selector message (e.g. prereq warning) keyed by semester id.
  const [selectorMessage, setSelectorMessage] = useState<Record<string, string>>({});
  const hasLoadedRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const placedCodes = getPlacedCourseCodes(semesters);

  // Load roadmap from Supabase (when signed in) or localStorage (otherwise) on mount.
  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;
    const load = async () => {
      setSaveStatus('loading');
      try {
        if (isSignedIn) {
          const data = await loadRoadmap();
          if (!cancelled && Array.isArray(data) && data.length > 0) setSemesters(data);
        } else {
          const cached = localStorage.getItem('transferai:roadmap');
          if (!cancelled && cached) {
            const parsed = JSON.parse(cached) as Semester[];
            if (Array.isArray(parsed) && parsed.length > 0) setSemesters(parsed);
          }
        }
      } catch (err) {
        console.warn('Could not load saved roadmap', err);
      } finally {
        if (!cancelled) {
          hasLoadedRef.current = true;
          setSaveStatus(isSignedIn ? 'idle' : 'offline');
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
    // loadRoadmap is stable per session; depending only on auth state is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isSignedIn]);

  // Debounced auto-save whenever semesters change after the initial load.
  useEffect(() => {
    if (!hasLoadedRef.current) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(async () => {
      if (isSignedIn) {
        setSaveStatus('saving');
        const { ok } = await saveRoadmap(semesters);
        setSaveStatus(ok ? 'saved' : 'error');
      } else {
        try {
          localStorage.setItem('transferai:roadmap', JSON.stringify(semesters));
          setSaveStatus('offline');
        } catch {
          setSaveStatus('error');
        }
      }
    }, 600);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [semesters, isSignedIn]);

  const addCourseToSemester = (semesterId: string, course: Course) => {
    const semesterIndex = semesters.findIndex((s) => s.id === semesterId);
    if (semesterIndex === -1) return;

    // The course is already on the roadmap somewhere — silently ignore.
    if (placedCodes.has(course.code)) return;

    // Enforce prerequisites: every prereq must already appear in an earlier semester.
    const earlier = getEarlierCourseCodes(semesters, semesterIndex);
    const missing = missingPrereqs(course, earlier);
    if (missing.length > 0) {
      const list = missing.join(', ');
      setSelectorMessage((prev) => ({
        ...prev,
        [semesterId]: `${course.code} requires ${list}. Add ${list} to an earlier semester first.`,
      }));
      return;
    }

    setSemesters(
      semesters.map((sem) =>
        sem.id === semesterId ? { ...sem, courses: [...sem.courses, course] } : sem,
      ),
    );
    setSelectorMessage((prev) => {
      const { [semesterId]: _removed, ...rest } = prev;
      return rest;
    });
    setShowCourseSelector(null);
  };

  const removeCourseFromSemester = (semesterId: string, courseId: string) => {
    setSemesters(
      semesters.map((sem) =>
        sem.id === semesterId
          ? { ...sem, courses: sem.courses.filter((c) => c.id !== courseId) }
          : sem,
      ),
    );
  };

  const getTotalUnits = (courses: Course[]) => {
    return courses.reduce((sum, course) => sum + course.units, 0);
  };

  const getCategoryColor = (category: Course['category']) => {
    switch (category) {
      case 'GE':
        return 'bg-blue-100 text-blue-700';
      case 'Major Prep':
        return 'bg-purple-100 text-purple-700';
      case 'Elective':
        return 'bg-green-100 text-green-700';
    }
  };

  const getTypeLabel = (type: Course['type']) => {
    switch (type) {
      case 'ASSIST':
        return 'ASSIST';
      case 'CalGETC':
        return 'CalGETC';
      case 'Regular':
        return 'Regular';
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h4 className="text-lg text-gray-900 mb-2">Your Transfer Roadmap</h4>
          <p className="text-sm text-gray-600">
            Drag and drop courses to customize your semester-by-semester plan. This roadmap includes
            ASSIST articulated courses and CalGETC requirements.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <SaveIndicator status={saveStatus} signedIn={isSignedIn} />
          <button
            onClick={() => downloadRoadmapPdf(semesters)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {semesters.map((semester) => (
          <div key={semester.id} className="border border-gray-300 rounded-lg p-4 bg-gray-50">
            <div className="flex items-center justify-between mb-4">
              <h5 className="text-lg text-gray-900">{semester.name}</h5>
              <div className="text-sm text-gray-600">
                {getTotalUnits(semester.courses)} units
              </div>
            </div>

            <div className="space-y-2 mb-4 min-h-[200px]">
              {semester.courses.map((course) => (
                <div
                  key={course.id}
                  className="bg-white p-3 rounded-lg border border-gray-200 group hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-start gap-2">
                    <GripVertical className="w-4 h-4 text-gray-400 mt-1 cursor-move" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-gray-900">
                            {course.code} - {course.name}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-xs px-2 py-0.5 rounded ${getCategoryColor(course.category)}`}>
                              {course.category}
                            </span>
                            <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded">
                              {getTypeLabel(course.type)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-sm text-gray-600">{course.units}u</span>
                          <button
                            onClick={() => removeCourseFromSemester(semester.id, course.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-100 rounded transition-opacity"
                          >
                            <X className="w-4 h-4 text-gray-500" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowCourseSelector(semester.id)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-600 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Course
            </button>

            {showCourseSelector === semester.id && (() => {
              const semesterIndex = semesters.findIndex((s) => s.id === semester.id);
              const earlier = getEarlierCourseCodes(semesters, semesterIndex);
              const selectable = AVAILABLE_COURSES.filter((c) => !placedCodes.has(c.code));
              const message = selectorMessage[semester.id];
              return (
                <div className="mt-3 p-3 bg-white rounded-lg border border-gray-300 max-h-72 overflow-y-auto">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm text-gray-700">Select a course:</div>
                    <button
                      onClick={() => {
                        setShowCourseSelector(null);
                        setSelectorMessage((prev) => {
                          const { [semester.id]: _removed, ...rest } = prev;
                          return rest;
                        });
                      }}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {message && (
                    <div className="mb-2 flex items-start gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>{message}</span>
                    </div>
                  )}

                  {selectable.length === 0 ? (
                    <div className="text-sm text-gray-500 px-3 py-4 text-center">
                      All available courses have been added.
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {selectable.map((course) => {
                        const missing = missingPrereqs(course, earlier);
                        const blocked = missing.length > 0;
                        return (
                          <button
                            key={course.id}
                            onClick={() => addCourseToSemester(semester.id, course)}
                            className={`w-full text-left px-3 py-2 rounded transition-colors ${
                              blocked
                                ? 'bg-gray-50 hover:bg-red-50 cursor-not-allowed opacity-70'
                                : 'hover:bg-gray-50'
                            }`}
                          >
                            <div className="text-sm text-gray-900">
                              {course.code} - {course.name}
                            </div>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span className={`text-xs px-2 py-0.5 rounded ${getCategoryColor(course.category)}`}>
                                {course.category}
                              </span>
                              <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded">
                                {getTypeLabel(course.type)}
                              </span>
                              <span className="text-xs text-gray-600">{course.units} units</span>
                              {blocked && (
                                <span className="text-xs px-2 py-0.5 rounded bg-red-100 text-red-700">
                                  Requires {missing.join(', ')}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div className="text-sm text-blue-900 mb-2">Legend:</div>
        <div className="flex flex-wrap gap-3 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-600 rounded"></div>
            <span className="text-gray-700">GE Courses</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-purple-600 rounded"></div>
            <span className="text-gray-700">Major Prep</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded">ASSIST</span>
            <span className="text-gray-700">= Articulated with target UC/CSU</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded">CalGETC</span>
            <span className="text-gray-700">= California GE Transfer Curriculum</span>
          </div>
        </div>
      </div>
    </div>
  );
}

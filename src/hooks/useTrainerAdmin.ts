import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ApplicationStatus,
  AssignedOrgMembership,
  AttendanceRecord,
  AttendanceStatus,
  CertificateTemplate,
  CourseEnrollment,
  CourseQuiz,
  CourseVideo,
  EnrollmentStatus,
  OrganizationProfile,
  OrganizationTrainer,
  QuizQuestion,
  TrackName,
  TrainerApplication,
  TrainerCourse,
} from '../types/campus';

export const ADMIN_EMAIL = 'safimughal08@gmail.com';

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
}

function toEmailKey(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
}

function orgTrainerLinkId(orgId: string, email: string): string {
  return `${orgId}__${toEmailKey(email)}`.slice(0, 128);
}

function mapApplication(data: Record<string, unknown>, id: string): TrainerApplication {
  return {
    applicantUid: String(data.applicantUid || id),
    displayName: String(data.displayName || ''),
    email: String(data.email || ''),
    specialty: String(data.specialty || 'AI Strategy'),
    experienceYears: Number(data.experienceYears || 0),
    bio: String(data.bio || ''),
    portfolioUrl: data.portfolioUrl ? String(data.portfolioUrl) : undefined,
    status: (data.status as ApplicationStatus) || 'pending',
    reviewNote: data.reviewNote ? String(data.reviewNote) : undefined,
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

function mapOrganization(data: Record<string, unknown>, id: string): OrganizationProfile {
  return {
    ownerUid: String(data.ownerUid || id),
    name: String(data.name || ''),
    orgType: data.orgType === 'school' ? 'school' : 'company',
    contactEmail: String(data.contactEmail || ''),
    tagline: String(data.tagline || ''),
    websiteUrl: data.websiteUrl ? String(data.websiteUrl) : undefined,
    status:
      data.status === 'verified'
        ? 'verified'
        : data.status === 'suspended'
        ? 'suspended'
        : data.status === 'rejected'
        ? 'rejected'
        : data.status === 'pending'
        ? 'pending'
        : 'active',
    accentColor: String(data.accentColor || '#5045C8'),
    certificateTitle: String(data.certificateTitle || 'Certificate of Mastery'),
    badgeLabel: String(data.badgeLabel || 'Verified Graduate'),
    sealText: String(data.sealText || 'VERIFIED 2026'),
    signerName: String(data.signerName || ''),
    signerTitle: String(data.signerTitle || ''),
    passingScore: Number(data.passingScore || 75),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

function mapCourse(data: Record<string, unknown>, id: string): TrainerCourse {
  return {
    id,
    trainerUid: String(data.trainerUid || ''),
    trainerName: String(data.trainerName || ''),
    title: String(data.title || ''),
    track: String(data.track || 'AI Strategy'),
    level: (data.level as TrainerCourse['level']) || 'Applied',
    description: String(data.description || ''),
    scheduleLabel: String(data.scheduleLabel || ''),
    status: data.status === 'draft' ? 'draft' : 'active',
    orgId: data.orgId ? String(data.orgId) : undefined,
    orgName: data.orgName ? String(data.orgName) : undefined,
    orgType:
      data.orgType === 'school' || data.orgType === 'company' ? data.orgType : undefined,
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

export function useTrainerAdmin(
  authReady: boolean,
  user: User | null,
  showToast: (msg: string) => void
) {
  const isVerified = Boolean(user && user.emailVerified);
  const isAdmin = Boolean(
    isVerified && user?.email?.toLowerCase() === ADMIN_EMAIL
  );

  const [myApplication, setMyApplication] = useState<TrainerApplication | null>(null);
  const [allApplications, setAllApplications] = useState<TrainerApplication[]>([]);
  const [publicCourses, setPublicCourses] = useState<TrainerCourse[]>([]);
  const [myCourses, setMyCourses] = useState<TrainerCourse[]>([]);
  const [adminAllCourses, setAdminAllCourses] = useState<TrainerCourse[]>([]);

  // Organization (Company / Educational Institute) state
  const [organization, setOrganization] = useState<OrganizationProfile | null>(null);
  const [orgLoaded, setOrgLoaded] = useState(false);
  const [orgTrainers, setOrgTrainers] = useState<OrganizationTrainer[]>([]);
  const [allOrganizations, setAllOrganizations] = useState<OrganizationProfile[]>([]);
  // Organizations that assigned THIS signed-in user's email as a trainer
  const [assignedOrgs, setAssignedOrgs] = useState<AssignedOrgMembership[]>([]);

  // Learner's own enrollment statuses across trainer/org courses
  const [myEnrollmentStatuses, setMyEnrollmentStatuses] = useState<
    Record<string, EnrollmentStatus>
  >({});

  // Subscribe to current user's trainer application
  useEffect(() => {
    if (!authReady || !user || !isVerified) {
      setMyApplication(null);
      return;
    }
    const uid = user.uid;
    const ref = doc(db, 'trainerApplications', uid);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) setMyApplication(null);
        else setMyApplication(mapApplication(snap.data(), snap.id));
      },
      () => {}
    );
    return unsub;
  }, [authReady, user?.uid, isVerified]);

  // Subscribe to current user's School/Company organization profile
  useEffect(() => {
    if (!authReady || !user || !isVerified) {
      setOrganization(null);
      setOrgTrainers([]);
      setOrgLoaded(true);
      return;
    }
    const uid = user.uid;
    setOrgLoaded(false);
    const ref = doc(db, 'organizations', uid);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) setOrganization(null);
        else setOrganization(mapOrganization(snap.data(), snap.id));
        setOrgLoaded(true);
      },
      () => {
        setOrgLoaded(true);
      }
    );
    return unsub;
  }, [authReady, user?.uid, isVerified]);

  // Subscribe to org's multiple trainers list (ONLY after admin approves the organization)
  const isOrgApprovedForRead = Boolean(
    organization && (organization.status === 'active' || organization.status === 'verified')
  );
  useEffect(() => {
    if (!authReady || !user || !isVerified || !isOrgApprovedForRead) {
      setOrgTrainers([]);
      return;
    }
    const orgId = user.uid;
    const path = `organizations/${orgId}/trainers`;
    const unsub = onSnapshot(
      query(collection(db, path), where('ownerUid', '==', orgId), limit(100)),
      (snap) => {
        const list: OrganizationTrainer[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            orgId: String(d.orgId || orgId),
            ownerUid: String(d.ownerUid || orgId),
            name: String(d.name || ''),
            email: String(d.email || ''),
            title: String(d.title || ''),
            specialtyTrack: String(d.specialtyTrack || 'AI Strategy'),
            status: d.status === 'inactive' ? 'inactive' : 'active',
            createdAtMs: toMs(d.createdAt),
            updatedAtMs: toMs(d.updatedAt),
          });
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setOrgTrainers(list);
      },
      () => {}
    );
    return unsub;
  }, [authReady, user?.uid, isVerified, isOrgApprovedForRead]);

  // Auto-sync missing root orgTrainerLinks for any existing trainers already added under this organization
  useEffect(() => {
    if (!authReady || !user || !isVerified || !isOrgApprovedForRead || !organization || orgTrainers.length === 0) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const existingSnap = await getDocs(
          query(collection(db, 'orgTrainerLinks'), where('orgId', '==', organization.ownerUid), limit(100))
        );
        if (cancelled) return;
        const existingIds = new Set<string>();
        existingSnap.forEach((d) => existingIds.add(d.id));
        const missing = orgTrainers.filter(
          (t) => !existingIds.has(orgTrainerLinkId(organization.ownerUid, t.email))
        );
        if (missing.length === 0) return;
        const batch = writeBatch(db);
        missing.forEach((t) => {
          const linkId = orgTrainerLinkId(organization.ownerUid, t.email);
          batch.set(doc(db, 'orgTrainerLinks', linkId), {
            orgId: organization.ownerUid,
            orgName: organization.name.slice(0, 120),
            orgType: organization.orgType,
            trainerId: t.id,
            trainerName: t.name.slice(0, 100),
            trainerEmail: t.email.trim().toLowerCase().slice(0, 200),
            title: (t.title || 'Faculty Trainer').slice(0, 100),
            specialtyTrack: t.specialtyTrack.slice(0, 60),
            status: t.status,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      } catch {
        // Backfill skipped silently if offline or unauthorized
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid, isVerified, isOrgApprovedForRead, organization, orgTrainers]);

  // Subscribe to organizations that assigned the current signed-in user's email as a trainer
  useEffect(() => {
    const email = user?.email?.trim().toLowerCase();
    if (!authReady || !user || !isVerified || !email) {
      setAssignedOrgs([]);
      return;
    }
    const path = 'orgTrainerLinks';
    const unsub = onSnapshot(
      query(collection(db, path), where('trainerEmail', '==', email), limit(50)),
      (snap) => {
        const list: AssignedOrgMembership[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            orgId: String(d.orgId || ''),
            orgName: String(d.orgName || 'Organization'),
            orgType: d.orgType === 'school' ? 'school' : 'company',
            trainerId: String(d.trainerId || ''),
            trainerName: String(d.trainerName || ''),
            trainerEmail: String(d.trainerEmail || email),
            title: String(d.title || 'Faculty Trainer'),
            specialtyTrack: String(d.specialtyTrack || 'AI Strategy'),
            status: d.status === 'inactive' ? 'inactive' : 'active',
            updatedAtMs: toMs(d.updatedAt),
          });
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setAssignedOrgs(list);
      },
      () => {}
    );
    return unsub;
  }, [authReady, user?.uid, user?.email, isVerified]);

  // Admin ONLY: live list of all trainer applications, organizations, and courses
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setAllApplications([]);
      setAdminAllCourses([]);
      setAllOrganizations([]);
      return;
    }

    const appsPath = 'trainerApplications';
    const unsubApps = onSnapshot(
      query(collection(db, appsPath), limit(100)),
      (snap) => {
        const list: TrainerApplication[] = [];
        snap.forEach((docSnap) => list.push(mapApplication(docSnap.data(), docSnap.id)));
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setAllApplications(list);
      },
      () => {}
    );

    const orgsPath = 'organizations';
    const unsubOrgs = onSnapshot(
      query(collection(db, orgsPath), limit(100)),
      (snap) => {
        const list: OrganizationProfile[] = [];
        snap.forEach((docSnap) => list.push(mapOrganization(docSnap.data(), docSnap.id)));
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setAllOrganizations(list);
      },
      () => {}
    );

    const coursesPath = 'trainerCourses';
    const unsubCourses = onSnapshot(
      query(collection(db, coursesPath), limit(100)),
      (snap) => {
        const list: TrainerCourse[] = [];
        snap.forEach((docSnap) => list.push(mapCourse(docSnap.data(), docSnap.id)));
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setAdminAllCourses(list);
      },
      () => {}
    );

    return () => {
      unsubApps();
      unsubOrgs();
      unsubCourses();
    };
  }, [authReady, isAdmin]);

  // Public active courses (visible to learners)
  useEffect(() => {
    if (!authReady) return;
    const path = 'trainerCourses';
    const unsub = onSnapshot(
      query(collection(db, path), where('status', '==', 'active'), limit(80)),
      (snap) => {
        const list: TrainerCourse[] = [];
        snap.forEach((docSnap) => list.push(mapCourse(docSnap.data(), docSnap.id)));
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setPublicCourses(list);
      },
      () => {}
    );
    return unsub;
  }, [authReady]);

  // Verified trainer OR assigned org trainer OR approved organization owner
  const trainerStatus: 'none' | ApplicationStatus = myApplication?.status ?? 'none';
  const isVerifiedTrainer = trainerStatus === 'approved';
  const activeAssignedOrgs = assignedOrgs.filter((m) => m.status === 'active');
  const isAssignedOrgTrainer = activeAssignedOrgs.length > 0;
  const hasOrgProfile = Boolean(organization);
  const isOrgOwner = Boolean(
    organization && (organization.status === 'active' || organization.status === 'verified')
  );
  const canAuthorCourses = isVerifiedTrainer || isOrgOwner || isAssignedOrgTrainer || isAdmin;

  // Live merged courses:
  // 1) Courses authored by this user (trainerUid == uid)
  // 2) Courses linked to this user's approved organization (orgId == uid)
  useEffect(() => {
    if (!authReady || !user || !isVerified || !canAuthorCourses) {
      setMyCourses([]);
      return;
    }
    const uid = user.uid;
    const path = 'trainerCourses';
    let ownMap = new Map<string, TrainerCourse>();
    let orgMap = new Map<string, TrainerCourse>();

    const emitMerged = () => {
      const merged = new Map<string, TrainerCourse>();
      ownMap.forEach((c, id) => merged.set(id, c));
      orgMap.forEach((c, id) => merged.set(id, c));
      const list = Array.from(merged.values());
      list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      setMyCourses(list);
    };

    const unsubOwn = onSnapshot(
      query(collection(db, path), where('trainerUid', '==', uid), limit(60)),
      (snap) => {
        const next = new Map<string, TrainerCourse>();
        snap.forEach((docSnap) => next.set(docSnap.id, mapCourse(docSnap.data(), docSnap.id)));
        ownMap = next;
        emitMerged();
      },
      () => {}
    );

    const unsubOrg = isOrgOwner
      ? onSnapshot(
          query(collection(db, path), where('orgId', '==', uid), limit(100)),
          (snap) => {
            const next = new Map<string, TrainerCourse>();
            snap.forEach((docSnap) => next.set(docSnap.id, mapCourse(docSnap.data(), docSnap.id)));
            orgMap = next;
            emitMerged();
          },
          () => {}
        )
      : () => {};

    return () => {
      unsubOwn();
      unsubOrg();
    };
  }, [authReady, user?.uid, isVerified, canAuthorCourses, isOrgOwner]);

  // Check current learner's enrollment status across public courses
  const refreshMyEnrollmentStatus = useCallback(
    async (courseId: string): Promise<EnrollmentStatus | null> => {
      if (!user || !user.emailVerified) return null;
      const enrollmentId = `self_${user.uid}`.slice(0, 64);
      try {
        const snap = await getDoc(
          doc(db, 'trainerCourses', courseId, 'enrollments', enrollmentId)
        );
        if (snap.exists()) {
          const status = (snap.data().status as EnrollmentStatus) || 'pending';
          setMyEnrollmentStatuses((prev) => ({ ...prev, [courseId]: status }));
          return status;
        }
        // Also check if trainer manually registered this student by email? We only query own studentUid for privacy.
        const qSnap = await getDocs(
          query(
            collection(db, 'trainerCourses', courseId, 'enrollments'),
            where('studentUid', '==', user.uid),
            limit(1)
          )
        );
        if (!qSnap.empty) {
          const status = (qSnap.docs[0].data().status as EnrollmentStatus) || 'pending';
          setMyEnrollmentStatuses((prev) => ({ ...prev, [courseId]: status }));
          return status;
        }
        return null;
      } catch {
        return null;
      }
    },
    [user]
  );

  // Batch-check statuses for visible public courses (one-time getDoc per course, bounded)
  useEffect(() => {
    if (!authReady || !user || !isVerified || publicCourses.length === 0) {
      if (!user) setMyEnrollmentStatuses({});
      return;
    }
    let cancelled = false;
    const enrollmentId = `self_${user.uid}`.slice(0, 64);
    Promise.all(
      publicCourses.slice(0, 25).map(async (c) => {
        try {
          const snap = await getDoc(
            doc(db, 'trainerCourses', c.id, 'enrollments', enrollmentId)
          );
          if (snap.exists()) {
            return [c.id, (snap.data().status as EnrollmentStatus) || 'pending'] as const;
          }
          return null;
        } catch {
          return null;
        }
      })
    ).then((results) => {
      if (cancelled) return;
      const next: Record<string, EnrollmentStatus> = {};
      results.forEach((entry) => {
        if (entry) next[entry[0]] = entry[1];
      });
      setMyEnrollmentStatuses(next);
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid, isVerified, publicCourses.length]);

  // ------------------------------------------------------------------
  // Organization (School / Company) Actions
  // ------------------------------------------------------------------
  const registerOrganization = useCallback(
    async (input: {
      name: string;
      orgType: 'school' | 'company';
      tagline: string;
      websiteUrl?: string;
    }) => {
      if (!user || !user.emailVerified || !user.email) {
        showToast('Sign in and verify your email first to register your organization');
        return false;
      }
      const name = input.name.trim().slice(0, 120);
      if (name.length < 2) {
        showToast('Enter your school or company name');
        return false;
      }
      const websiteUrl = input.websiteUrl?.trim().slice(0, 300) || '';
      if (websiteUrl && !/^https:\/\/[^\s]+$/i.test(websiteUrl)) {
        showToast('Website URL must start with https:// (or leave it empty)');
        return false;
      }
      const ref = doc(db, 'organizations', user.uid);
      try {
        // If this account already submitted an organization request, update it instead of recreating
        if (organization) {
          const updates: Record<string, unknown> = {
            name,
            orgType: input.orgType,
            tagline: input.tagline.trim().slice(0, 240),
            websiteUrl,
            updatedAt: serverTimestamp(),
          };
          if (organization.status === 'rejected') {
            updates.status = 'pending';
          }
          await updateDoc(ref, updates);
          showToast(
            organization.status === 'rejected'
              ? `${name} updated and resubmitted for admin approval`
              : `${name} details updated`
          );
          return true;
        }
        const payload: Record<string, unknown> = {
          ownerUid: user.uid,
          name,
          orgType: input.orgType,
          contactEmail: user.email.slice(0, 200),
          tagline: input.tagline.trim().slice(0, 240),
          status: 'pending',
          accentColor: input.orgType === 'school' ? '#5045C8' : '#0F766E',
          certificateTitle:
            input.orgType === 'school' ? 'Official Certificate of Completion' : 'Verified Corporate Credential',
          badgeLabel: input.orgType === 'school' ? 'Certified Scholar' : 'Certified Specialist',
          sealText: 'VERIFIED 2026',
          signerName: (user.displayName || name).slice(0, 80),
          signerTitle: input.orgType === 'school' ? 'Academic Director' : 'Head of Learning',
          passingScore: 75,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (websiteUrl) {
          payload.websiteUrl = websiteUrl;
        }
        await setDoc(ref, payload);
        showToast(`${name} submitted for admin approval`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `organizations/${user.uid}`);
      }
    },
    [user, organization, showToast]
  );

  const updateOrganization = useCallback(
    async (patch: Partial<{
      name: string;
      orgType: 'school' | 'company';
      tagline: string;
      websiteUrl: string;
      accentColor: string;
      certificateTitle: string;
      badgeLabel: string;
      sealText: string;
      signerName: string;
      signerTitle: string;
      passingScore: number;
      resubmitForApproval?: boolean;
    }>) => {
      if (!user || !organization) return false;
      const ref = doc(db, 'organizations', user.uid);
      try {
        const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.name !== undefined) {
          const cleanName = patch.name.trim().slice(0, 120);
          if (cleanName.length < 2) {
            showToast('Enter your company or educational institute name');
            return false;
          }
          updates.name = cleanName;
        }
        if (patch.orgType !== undefined) updates.orgType = patch.orgType;
        if (patch.tagline !== undefined) updates.tagline = patch.tagline.trim().slice(0, 240);
        if (patch.websiteUrl !== undefined) {
          const cleanUrl = patch.websiteUrl.trim().slice(0, 300);
          if (cleanUrl && !/^https:\/\/[^\s]+$/i.test(cleanUrl)) {
            showToast('Website URL must start with https:// (or leave it empty)');
            return false;
          }
          updates.websiteUrl = cleanUrl;
        }
        if (patch.accentColor !== undefined && /^#[0-9a-fA-F]{6}$/.test(patch.accentColor)) {
          updates.accentColor = patch.accentColor;
        }
        if (patch.certificateTitle !== undefined) {
          updates.certificateTitle = patch.certificateTitle.trim().slice(0, 100);
        }
        if (patch.badgeLabel !== undefined) {
          updates.badgeLabel = patch.badgeLabel.trim().slice(0, 60);
        }
        if (patch.sealText !== undefined) {
          updates.sealText = patch.sealText.trim().slice(0, 40);
        }
        if (patch.signerName !== undefined) {
          updates.signerName = patch.signerName.trim().slice(0, 80);
        }
        if (patch.signerTitle !== undefined) {
          updates.signerTitle = patch.signerTitle.trim().slice(0, 80);
        }
        if (patch.passingScore !== undefined) {
          updates.passingScore = Math.max(1, Math.min(100, Math.round(patch.passingScore)));
        }
        if (patch.resubmitForApproval && organization.status === 'rejected') {
          updates.status = 'pending';
        }
        await updateDoc(ref, updates);
        showToast(
          patch.resubmitForApproval && organization.status === 'rejected'
            ? 'Registration details updated and resubmitted for approval'
            : 'Registration details saved'
        );
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `organizations/${user.uid}`);
      }
    },
    [user, organization, showToast]
  );

  const reviewOrganizationStatus = useCallback(
    async (
      orgId: string,
      status: 'pending' | 'active' | 'verified' | 'suspended' | 'rejected'
    ) => {
      if (!isAdmin) {
        showToast('Admin access required');
        return false;
      }
      try {
        await updateDoc(doc(db, 'organizations', orgId), {
          status,
          updatedAt: serverTimestamp(),
        });
        const label =
          status === 'verified'
            ? 'approved & verified'
            : status === 'active'
            ? 'activated'
            : status === 'rejected'
            ? 'rejected'
            : status === 'suspended'
            ? 'suspended'
            : 're-opened for review';
        showToast(`Organization ${label}`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `organizations/${orgId}`);
      }
    },
    [isAdmin, showToast]
  );

  const addOrgTrainer = useCallback(
    async (input: {
      name: string;
      email: string;
      title?: string;
      specialtyTrack: TrackName;
    }) => {
      if (!user || !organization) return false;
      const name = input.name.trim().slice(0, 100);
      const email = input.email.trim().toLowerCase().slice(0, 200);
      const title = (input.title || 'Faculty Trainer').trim().slice(0, 100);
      const track = input.specialtyTrack.trim().slice(0, 60) || 'AI Strategy';
      if (name.length < 2 || !email.includes('@') || track.length < 2) {
        showToast('Enter trainer name, valid email, and track');
        return false;
      }
      const trainerId = safeId('tr');
      const linkId = orgTrainerLinkId(user.uid, email);
      const path = `organizations/${user.uid}/trainers/${trainerId}`;
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'organizations', user.uid, 'trainers', trainerId), {
          orgId: user.uid,
          ownerUid: user.uid,
          name,
          email,
          title,
          specialtyTrack: track,
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'orgTrainerLinks', linkId), {
          orgId: user.uid,
          orgName: organization.name.slice(0, 120),
          orgType: organization.orgType,
          trainerId,
          trainerName: name,
          trainerEmail: email,
          title,
          specialtyTrack: track,
          status: 'active',
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        showToast(`${name} added & linked to ${organization.name}`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, organization, showToast]
  );

  const updateOrgTrainerStatus = useCallback(
    async (trainerId: string, status: 'active' | 'inactive') => {
      if (!user || !organization) return false;
      const path = `organizations/${user.uid}/trainers/${trainerId}`;
      const existingTrainer = orgTrainers.find((t) => t.id === trainerId);
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'organizations', user.uid, 'trainers', trainerId), {
          status,
          updatedAt: serverTimestamp(),
        });
        if (existingTrainer) {
          const linkId = orgTrainerLinkId(user.uid, existingTrainer.email);
          batch.set(doc(db, 'orgTrainerLinks', linkId), {
            orgId: user.uid,
            orgName: organization.name.slice(0, 120),
            orgType: organization.orgType,
            trainerId: existingTrainer.id,
            trainerName: existingTrainer.name.slice(0, 100),
            trainerEmail: existingTrainer.email.trim().toLowerCase().slice(0, 200),
            title: (existingTrainer.title || 'Faculty Trainer').slice(0, 100),
            specialtyTrack: existingTrainer.specialtyTrack.slice(0, 60),
            status,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        showToast(`Trainer marked ${status}`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, organization, orgTrainers, showToast]
  );

  const deleteOrgTrainer = useCallback(
    async (trainerId: string) => {
      if (!user || !organization) return false;
      const path = `organizations/${user.uid}/trainers/${trainerId}`;
      const existingTrainer = orgTrainers.find((t) => t.id === trainerId);
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'organizations', user.uid, 'trainers', trainerId));
        if (existingTrainer) {
          const linkId = orgTrainerLinkId(user.uid, existingTrainer.email);
          batch.delete(doc(db, 'orgTrainerLinks', linkId));
        }
        await batch.commit();
        showToast('Trainer removed from team');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, organization, orgTrainers, showToast]
  );

  // ------------------------------------------------------------------
  // Application Actions
  // ------------------------------------------------------------------
  const submitApplication = useCallback(
    async (input: {
      specialty: TrackName;
      experienceYears: number;
      bio: string;
      portfolioUrl?: string;
    }) => {
      if (!user || !user.emailVerified || !user.email) {
        showToast('Sign in with Google first to apply');
        return false;
      }
      const specialty = input.specialty.trim().slice(0, 60);
      const bio = input.bio.trim().slice(0, 1200);
      if (specialty.length < 2) {
        showToast('Please enter a specialty track (at least 2 characters)');
        return false;
      }
      if (bio.length < 10) {
        showToast('Please write at least 10 characters in your bio');
        return false;
      }
      const portfolio = input.portfolioUrl?.trim().slice(0, 300) || '';
      if (portfolio && !/^https:\/\/[^\s]+$/i.test(portfolio)) {
        showToast('Portfolio URL must start with https:// (or leave it empty)');
        return false;
      }
      const exp = Math.max(0, Math.min(60, Math.round(Number(input.experienceYears) || 0)));
      const ref = doc(db, 'trainerApplications', user.uid);

      try {
        if (myApplication?.status === 'rejected') {
          await updateDoc(ref, {
            specialty,
            experienceYears: exp,
            bio,
            ...(portfolio ? { portfolioUrl: portfolio } : {}),
            status: 'pending',
            updatedAt: serverTimestamp(),
          });
        } else {
          const payload: Record<string, unknown> = {
            applicantUid: user.uid,
            displayName: (user.displayName || user.email.split('@')[0]).slice(0, 100),
            email: user.email.slice(0, 200),
            specialty,
            experienceYears: exp,
            bio,
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (portfolio) payload.portfolioUrl = portfolio;
          await setDoc(ref, payload);
        }
        showToast('Trainer application submitted for admin review');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `trainerApplications/${user.uid}`);
      }
    },
    [user, myApplication, showToast]
  );

  const reviewApplication = useCallback(
    async (applicantUid: string, status: ApplicationStatus, reviewNote = '') => {
      if (!isAdmin) {
        showToast('Admin access required');
        return false;
      }
      const ref = doc(db, 'trainerApplications', applicantUid);
      try {
        await updateDoc(ref, {
          status,
          reviewNote: reviewNote.trim().slice(0, 500),
          updatedAt: serverTimestamp(),
        });
        showToast(
          status === 'approved'
            ? 'Trainer verified & unlocked'
            : status === 'rejected'
            ? 'Application marked rejected'
            : 'Application set to pending'
        );
        return true;
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `trainerApplications/${applicantUid}`
        );
      }
    },
    [isAdmin, showToast]
  );

  // ------------------------------------------------------------------
  // Course Management (Trainer OR School/Company Organization)
  // ------------------------------------------------------------------
  const createCourse = useCallback(
    async (input: {
      title: string;
      track: TrackName;
      level: TrainerCourse['level'];
      description: string;
      scheduleLabel: string;
      status: 'active' | 'draft';
      trainerNameOverride?: string;
      useOrgBrand?: boolean;
      targetOrgId?: string;
    }) => {
      if (!user || !canAuthorCourses) {
        showToast('Verified trainer or organization access required');
        return null;
      }
      const title = input.title.trim().slice(0, 140);
      const track = input.track.trim().slice(0, 60);
      const description = input.description.trim().slice(0, 1500);
      const scheduleLabel = input.scheduleLabel.trim().slice(0, 80);
      if (title.length < 3 || track.length < 2 || description.length < 10 || scheduleLabel.length < 2) {
        showToast('Please complete course title, custom track, schedule, and description');
        return null;
      }

      const courseId = safeId('course');
      const ref = doc(db, 'trainerCourses', courseId);
      const assignedMatch = input.targetOrgId
        ? activeAssignedOrgs.find((m) => m.orgId === input.targetOrgId)
        : null;
      const useOwnOrg = Boolean(input.useOrgBrand && organization && !assignedMatch);
      const assignedTrainer = (
        input.trainerNameOverride?.trim() ||
        assignedMatch?.trainerName ||
        user.displayName ||
        myApplication?.displayName ||
        organization?.name ||
        'Trainer'
      ).slice(0, 100);

      try {
        const payload: Record<string, unknown> = {
          trainerUid: user.uid,
          trainerName: assignedTrainer,
          title,
          track,
          level: input.level,
          description,
          scheduleLabel,
          status: input.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (assignedMatch) {
          payload.orgId = assignedMatch.orgId;
          payload.orgName = assignedMatch.orgName.slice(0, 120);
          payload.orgType = assignedMatch.orgType;
        } else if (useOwnOrg && organization) {
          payload.orgId = organization.ownerUid;
          payload.orgName = organization.name.slice(0, 120);
          payload.orgType = organization.orgType;
        }
        await setDoc(ref, payload);
        showToast(
          assignedMatch
            ? `Course published under ${assignedMatch.orgName}`
            : useOwnOrg && organization
            ? `Course published under ${organization.name}`
            : 'Course published'
        );
        return courseId;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `trainerCourses/${courseId}`);
      }
    },
    [user, canAuthorCourses, activeAssignedOrgs, myApplication, organization, showToast]
  );

  // Link or unlink an existing course to/from an assigned company or educational institute
  const assignCourseToOrg = useCallback(
    async (
      courseId: string,
      targetOrg: { orgId: string; orgName: string; orgType: 'school' | 'company' } | null
    ) => {
      if (!user || !isVerified) return false;
      const ref = doc(db, 'trainerCourses', courseId);
      try {
        if (targetOrg) {
          await updateDoc(ref, {
            orgId: targetOrg.orgId,
            orgName: targetOrg.orgName.slice(0, 120),
            orgType: targetOrg.orgType,
            updatedAt: serverTimestamp(),
          });
          showToast(`Course linked to ${targetOrg.orgName}`);
        } else {
          await updateDoc(ref, {
            orgId: deleteField(),
            orgName: deleteField(),
            orgType: deleteField(),
            updatedAt: serverTimestamp(),
          });
          showToast('Course unlinked from organization');
        }
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `trainerCourses/${courseId}`);
      }
    },
    [user, isVerified, showToast]
  );

  const updateCourse = useCallback(
    async (
      courseId: string,
      input: {
        title: string;
        trainerName: string;
        track: TrackName;
        level: TrainerCourse['level'];
        description: string;
        scheduleLabel: string;
        status: 'active' | 'draft';
      }
    ): Promise<boolean> => {
      if (!user || !isVerified) return false;
      const cleanTitle = input.title.trim().slice(0, 140);
      const cleanTrainer = input.trainerName.trim().slice(0, 100);
      const cleanTrack = input.track.trim().slice(0, 60);
      const cleanDesc = input.description.trim().slice(0, 1500);
      const cleanSchedule = input.scheduleLabel.trim().slice(0, 80);

      if (
        cleanTitle.length < 3 ||
        cleanTrainer.length < 1 ||
        cleanTrack.length < 2 ||
        cleanDesc.length < 10 ||
        cleanSchedule.length < 2
      ) {
        showToast('Please fill in all required course fields');
        return false;
      }

      const ref = doc(db, 'trainerCourses', courseId);
      try {
        await updateDoc(ref, {
          title: cleanTitle,
          trainerName: cleanTrainer,
          track: cleanTrack,
          level: input.level,
          description: cleanDesc,
          scheduleLabel: cleanSchedule,
          status: input.status === 'draft' ? 'draft' : 'active',
          updatedAt: serverTimestamp(),
        });
        showToast('Course details updated');
        return true;
      } catch (error) {
        showToast('Could not update course details');
        return false;
      }
    },
    [user, isVerified, showToast]
  );

  const deleteCourse = useCallback(
    async (courseId: string) => {
      if (!user || !canAuthorCourses) return false;
      try {
        await deleteDoc(doc(db, 'trainerCourses', courseId));
        showToast('Course removed');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `trainerCourses/${courseId}`);
      }
    },
    [user, canAuthorCourses, showToast]
  );

  // ------------------------------------------------------------------
  // Daily Sessions: Video Links OR Text / Reading Lessons
  // ------------------------------------------------------------------
  const loadCourseVideos = useCallback(async (courseId: string): Promise<CourseVideo[]> => {
    const path = `trainerCourses/${courseId}/videos`;
    try {
      const snap = await getDocs(query(collection(db, path), limit(100)));
      const list: CourseVideo[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const contentType: 'video' | 'text' =
          d.contentType === 'text' ? 'text' : 'video';
        list.push({
          id: docSnap.id,
          courseId: d.courseId,
          trainerUid: d.trainerUid,
          sessionDate: d.sessionDate,
          title: d.title,
          contentType,
          videoUrl: d.videoUrl || '',
          textContent: d.textContent || '',
          notes: d.notes || '',
          transcript: d.transcript || '',
          createdAtMs: toMs(d.createdAt),
        });
      });
      list.sort(
        (a, b) => a.sessionDate.localeCompare(b.sessionDate) || a.createdAtMs - b.createdAtMs
      );
      return list;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const addCourseVideo = useCallback(
    async (
      courseId: string,
      input: {
        sessionDate: string;
        title: string;
        contentType?: 'video' | 'text';
        videoUrl?: string;
        textContent?: string;
        notes?: string;
        transcript?: string;
      }
    ) => {
      if (!user || !canAuthorCourses) return false;
      const contentType: 'video' | 'text' =
        input.contentType === 'text' ? 'text' : 'video';
      const cleanTitle = input.title.trim().slice(0, 140);
      if (cleanTitle.length < 2) {
        showToast('Enter a lesson title');
        return false;
      }

      const cleanUrl = (input.videoUrl || '').trim().slice(0, 500);
      const cleanText = (input.textContent || '').trim().slice(0, 120000);
      const wordCount = cleanText ? cleanText.split(/\s+/).filter(Boolean).length : 0;

      if (contentType === 'video') {
        if (!cleanUrl.startsWith('https://')) {
          showToast('Video URL must start with https://');
          return false;
        }
      } else {
        if (cleanText.length < 5) {
          showToast('Enter at least 5 characters of lesson text');
          return false;
        }
        if (wordCount > 10000) {
          showToast(`Text lesson exceeds 10,000 words (${wordCount.toLocaleString()} words)`);
          return false;
        }
      }

      const videoId = safeId('vid');
      const path = `trainerCourses/${courseId}/videos/${videoId}`;
      const ownerCourse = myCourses.find((c) => c.id === courseId);
      try {
        const payload: Record<string, unknown> = {
          courseId,
          trainerUid: ownerCourse?.trainerUid || user.uid,
          sessionDate: input.sessionDate,
          title: cleanTitle,
          contentType,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (contentType === 'video') {
          payload.videoUrl = cleanUrl;
        } else {
          payload.textContent = cleanText;
          if (cleanUrl.startsWith('https://')) payload.videoUrl = cleanUrl;
        }
        if (input.notes?.trim()) payload.notes = input.notes.trim().slice(0, 1000);
        if (input.transcript?.trim()) payload.transcript = input.transcript.trim().slice(0, 12000);
        await setDoc(doc(db, 'trainerCourses', courseId, 'videos', videoId), payload);
        showToast(contentType === 'text' ? 'Text lesson published' : 'Video lesson published');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, canAuthorCourses, myCourses, showToast]
  );

  const updateCourseVideo = useCallback(
    async (
      courseId: string,
      videoId: string,
      input: {
        sessionDate: string;
        title: string;
        contentType: 'video' | 'text';
        videoUrl?: string;
        textContent?: string;
        notes?: string;
        transcript?: string;
      }
    ): Promise<boolean> => {
      if (!user || !isVerified) return false;
      const contentType: 'video' | 'text' = input.contentType === 'text' ? 'text' : 'video';
      const cleanTitle = input.title.trim().slice(0, 140);
      const cleanUrl = (input.videoUrl || '').trim().slice(0, 500);
      const cleanText = (input.textContent || '').trim().slice(0, 120000);
      const wordCount = cleanText ? cleanText.split(/\s+/).filter(Boolean).length : 0;

      if (cleanTitle.length < 2) {
        showToast('Enter a lesson title');
        return false;
      }
      if (contentType === 'video' && !cleanUrl.startsWith('https://')) {
        showToast('Video URL must start with https://');
        return false;
      }
      if (contentType === 'text' && (cleanText.length < 5 || wordCount > 10000)) {
        showToast('Text lesson must be between 5 characters and 10,000 words');
        return false;
      }

      const ref = doc(db, 'trainerCourses', courseId, 'videos', videoId);
      const payload: Record<string, unknown> = {
        sessionDate: input.sessionDate,
        title: cleanTitle,
        contentType,
        updatedAt: serverTimestamp(),
      };
      if (contentType === 'video') {
        payload.videoUrl = cleanUrl;
        payload.textContent = deleteField();
        payload.transcript = input.transcript?.trim()
          ? input.transcript.trim().slice(0, 12000)
          : deleteField();
      } else {
        payload.textContent = cleanText;
        payload.transcript = deleteField();
        payload.videoUrl = cleanUrl.startsWith('https://') ? cleanUrl : deleteField();
      }
      payload.notes = input.notes?.trim() ? input.notes.trim().slice(0, 1000) : deleteField();

      try {
        await updateDoc(ref, payload);
        showToast('Lesson updated');
        return true;
      } catch {
        showToast('Could not update lesson');
        return false;
      }
    },
    [user, isVerified, showToast]
  );

  const deleteCourseVideo = useCallback(
    async (courseId: string, videoId: string) => {
      const path = `trainerCourses/${courseId}/videos/${videoId}`;
      try {
        await deleteDoc(doc(db, 'trainerCourses', courseId, 'videos', videoId));
        showToast('Lesson removed');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [showToast]
  );

  // ------------------------------------------------------------------
  // Student Enrollments (Approval Required!)
  // ------------------------------------------------------------------
  const loadEnrollments = useCallback(
    async (course: TrainerCourse): Promise<CourseEnrollment[]> => {
      if (!user || !isVerified) return [];
      const path = `trainerCourses/${course.id}/enrollments`;
      const isOrgManager = isOrgOwner && course.orgId === user.uid;
      try {
        const q =
          isAdmin || isOrgManager
            ? query(collection(db, path), limit(200))
            : course.trainerUid === user.uid
            ? query(collection(db, path), where('trainerUid', '==', user.uid), limit(200))
            : query(collection(db, path), where('studentUid', '==', user.uid), limit(5));
        const snap = await getDocs(q);
        const list: CourseEnrollment[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            courseId: d.courseId,
            trainerUid: d.trainerUid,
            studentName: d.studentName,
            studentEmail: d.studentEmail,
            studentUid: d.studentUid || '',
            cohortNote: d.cohortNote || '',
            status: (d.status as EnrollmentStatus) || 'pending',
            enrolledAtMs: toMs(d.enrolledAt),
            updatedAtMs: d.updatedAt ? toMs(d.updatedAt) : undefined,
          });
        });
        list.sort((a, b) => {
          if (a.status === 'pending' && b.status !== 'pending') return -1;
          if (b.status === 'pending' && a.status !== 'pending') return 1;
          return b.enrolledAtMs - a.enrolledAtMs;
        });
        return list;
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    },
    [user, isVerified, isAdmin, isOrgOwner]
  );

  const registerStudent = useCallback(
    async (
      courseId: string,
      input: { studentName: string; studentEmail: string; cohortNote?: string }
    ) => {
      if (!user || !canAuthorCourses) return false;
      const name = input.studentName.trim().slice(0, 100);
      const email = input.studentEmail.trim().toLowerCase().slice(0, 200);
      if (!name || !email.includes('@')) {
        showToast('Enter a valid student name and email');
        return false;
      }
      const enrollmentId = safeId('stu');
      const path = `trainerCourses/${courseId}/enrollments/${enrollmentId}`;
      const ownerCourse = myCourses.find((c) => c.id === courseId);
      try {
        const payload: Record<string, unknown> = {
          courseId,
          trainerUid: ownerCourse?.trainerUid || user.uid,
          studentName: name,
          studentEmail: email,
          studentUid: '',
          status: 'approved',
          enrolledAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.cohortNote?.trim()) {
          payload.cohortNote = input.cohortNote.trim().slice(0, 200);
        }
        await setDoc(doc(db, 'trainerCourses', courseId, 'enrollments', enrollmentId), payload);
        showToast(`${name} approved & added to course`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, canAuthorCourses, myCourses, showToast]
  );

  // Student submits PENDING enrollment request (MUST be approved by trainer/org!)
  const selfEnrollInCourse = useCallback(
    async (course: TrainerCourse) => {
      if (!user || !user.emailVerified || !user.email) {
        showToast('Sign in with Google to request enrollment');
        return false;
      }
      const currentStatus = myEnrollmentStatuses[course.id];
      if (currentStatus === 'approved') {
        showToast('You are already approved in this course');
        return true;
      }
      if (currentStatus === 'pending') {
        showToast('Your request is waiting for trainer approval');
        return false;
      }

      const enrollmentId = `self_${user.uid}`.slice(0, 64);
      const ref = doc(db, 'trainerCourses', course.id, 'enrollments', enrollmentId);
      const path = `trainerCourses/${course.id}/enrollments/${enrollmentId}`;
      try {
        if (currentStatus === 'rejected') {
          await updateDoc(ref, {
            status: 'pending',
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            courseId: course.id,
            trainerUid: course.trainerUid,
            studentName: (user.displayName || user.email.split('@')[0]).slice(0, 100),
            studentEmail: user.email.slice(0, 200),
            studentUid: user.uid,
            cohortNote: 'Learner enrollment request',
            status: 'pending',
            enrolledAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        setMyEnrollmentStatuses((prev) => ({ ...prev, [course.id]: 'pending' }));
        showToast(`Enrollment request sent to ${course.trainerName} for approval`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, myEnrollmentStatuses, showToast]
  );

  const reviewEnrollment = useCallback(
    async (courseId: string, enrollmentId: string, status: EnrollmentStatus) => {
      if (!user || !canAuthorCourses) return false;
      const path = `trainerCourses/${courseId}/enrollments/${enrollmentId}`;
      try {
        await updateDoc(doc(db, 'trainerCourses', courseId, 'enrollments', enrollmentId), {
          status,
          updatedAt: serverTimestamp(),
        });
        showToast(
          status === 'approved'
            ? 'Student approved & enrolled'
            : status === 'rejected'
            ? 'Enrollment request declined'
            : 'Request moved back to pending'
        );
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, canAuthorCourses, showToast]
  );

  const removeEnrollment = useCallback(
    async (courseId: string, enrollmentId: string) => {
      const path = `trainerCourses/${courseId}/enrollments/${enrollmentId}`;
      try {
        await deleteDoc(doc(db, 'trainerCourses', courseId, 'enrollments', enrollmentId));
        showToast('Student removed from course');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [showToast]
  );

  // ------------------------------------------------------------------
  // Attendance Management
  // ------------------------------------------------------------------
  const loadAttendance = useCallback(
    async (course: TrainerCourse): Promise<AttendanceRecord[]> => {
      const isOrgManager = Boolean(user && isOrgOwner && course.orgId === user.uid);
      if (!user || (!isAdmin && !isOrgManager && course.trainerUid !== user.uid)) return [];
      const path = `trainerCourses/${course.id}/attendance`;
      try {
        const q =
          isAdmin || isOrgManager
            ? query(collection(db, path), limit(500))
            : query(collection(db, path), where('trainerUid', '==', user.uid), limit(500));
        const snap = await getDocs(q);
        const list: AttendanceRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            courseId: d.courseId,
            trainerUid: d.trainerUid,
            enrollmentId: d.enrollmentId,
            studentName: d.studentName,
            date: d.date,
            status: d.status as AttendanceStatus,
            updatedAtMs: toMs(d.updatedAt),
          });
        });
        return list;
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    },
    [user, isAdmin, isOrgOwner]
  );

  const saveAttendanceBatch = useCallback(
    async (
      courseId: string,
      date: string,
      entries: Array<{ enrollmentId: string; studentName: string; status: AttendanceStatus }>
    ) => {
      if (!user || !canAuthorCourses) return false;
      if (entries.length === 0) return false;
      const ownerCourse = myCourses.find((c) => c.id === courseId);
      const targetTrainerUid = ownerCourse?.trainerUid || user.uid;
      try {
        const batch = writeBatch(db);
        entries.forEach((e) => {
          const attId = `${date}_${e.enrollmentId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
          const ref = doc(db, 'trainerCourses', courseId, 'attendance', attId);
          batch.set(ref, {
            courseId,
            trainerUid: targetTrainerUid,
            enrollmentId: e.enrollmentId,
            studentName: e.studentName.slice(0, 100),
            date,
            status: e.status,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
        showToast(`Attendance saved for ${date}`);
        return true;
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `trainerCourses/${courseId}/attendance`
        );
      }
    },
    [user, canAuthorCourses, myCourses, showToast]
  );

  // ------------------------------------------------------------------
  // Course Final Quiz
  // ------------------------------------------------------------------
  const loadCourseQuiz = useCallback(async (courseId: string): Promise<CourseQuiz | null> => {
    const path = `trainerCourses/${courseId}/quizzes/final`;
    try {
      const snap = await getDoc(doc(db, 'trainerCourses', courseId, 'quizzes', 'final'));
      if (!snap.exists()) return null;
      const d = snap.data();
      let questions: QuizQuestion[] = [];
      try {
        const parsed = JSON.parse(String(d.questionsJson || '[]'));
        if (Array.isArray(parsed)) questions = parsed;
      } catch {
        questions = [];
      }
      return {
        courseId: String(d.courseId || courseId),
        title: String(d.title || 'Final Verification Quiz'),
        passingScore: Number(d.passingScore || 75),
        questions,
        updatedAtMs: toMs(d.updatedAt),
      };
    } catch {
      return null;
    }
  }, []);

  const saveCourseQuiz = useCallback(
    async (
      courseId: string,
      input: { title: string; passingScore: number; questions: QuizQuestion[] }
    ) => {
      if (!user || !canAuthorCourses) return false;
      const cleanQuestions = input.questions
        .map((q, idx) => ({
          id: q.id || `q_${idx}`,
          question: q.question.trim().slice(0, 300),
          options: q.options.map((o) => o.trim().slice(0, 180)).slice(0, 4),
          correctIndex: Math.max(0, Math.min(3, q.correctIndex)),
          explanation: (q.explanation || '').trim().slice(0, 300),
        }))
        .filter((q) => q.question.length >= 3 && q.options.every((o) => o.length >= 1));

      if (cleanQuestions.length === 0) {
        showToast('Add at least one complete quiz question with 4 options');
        return false;
      }

      const questionsJson = JSON.stringify(cleanQuestions);
      if (questionsJson.length > 24000) {
        showToast('Quiz is too large — shorten some questions or options');
        return false;
      }

      const path = `trainerCourses/${courseId}/quizzes/final`;
      const ownerCourse = myCourses.find((c) => c.id === courseId);
      try {
        await setDoc(doc(db, 'trainerCourses', courseId, 'quizzes', 'final'), {
          courseId,
          trainerUid: ownerCourse?.trainerUid || user.uid,
          title: input.title.trim().slice(0, 140) || 'Final Verification Quiz',
          passingScore: Math.max(1, Math.min(100, Math.round(input.passingScore || 75))),
          questionsJson,
          updatedAt: serverTimestamp(),
        });
        showToast('Course quiz saved');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, canAuthorCourses, myCourses, showToast]
  );

  // ------------------------------------------------------------------
  // Custom Certificate & Badge Template
  // ------------------------------------------------------------------
  const loadCertificateTemplate = useCallback(
    async (courseId: string): Promise<CertificateTemplate | null> => {
      try {
        const snap = await getDoc(
          doc(db, 'trainerCourses', courseId, 'templates', 'certificate')
        );
        if (!snap.exists()) return null;
        const d = snap.data();
        return {
          courseId: String(d.courseId || courseId),
          issuerName: String(d.issuerName || 'Forge'),
          issuerType: (d.issuerType as CertificateTemplate['issuerType']) || 'trainer',
          certificateTitle: String(d.certificateTitle || 'Certificate of Mastery'),
          badgeLabel: String(d.badgeLabel || 'Verified Graduate'),
          subtitle: String(d.subtitle || ''),
          accentColor: String(d.accentColor || '#5045C8'),
          sealText: String(d.sealText || 'VERIFIED 2026'),
          signerName: String(d.signerName || ''),
          signerTitle: String(d.signerTitle || ''),
          passingScore: Number(d.passingScore || 75),
          updatedAtMs: toMs(d.updatedAt),
        };
      } catch {
        return null;
      }
    },
    []
  );

  const saveCertificateTemplate = useCallback(
    async (courseId: string, template: Omit<CertificateTemplate, 'courseId' | 'updatedAtMs'>) => {
      if (!user || !canAuthorCourses) return false;
      const safeAccent = /^#[0-9a-fA-F]{6}$/.test(template.accentColor)
        ? template.accentColor
        : '#5045C8';
      const path = `trainerCourses/${courseId}/templates/certificate`;
      const ownerCourse = myCourses.find((c) => c.id === courseId);
      try {
        await setDoc(doc(db, 'trainerCourses', courseId, 'templates', 'certificate'), {
          courseId,
          trainerUid: ownerCourse?.trainerUid || user.uid,
          issuerName: template.issuerName.trim().slice(0, 120) || 'Forge Trainer',
          issuerType: template.issuerType,
          certificateTitle: template.certificateTitle.trim().slice(0, 100) || 'Certificate of Mastery',
          badgeLabel: template.badgeLabel.trim().slice(0, 60) || 'Verified Graduate',
          subtitle: (template.subtitle || '').trim().slice(0, 220),
          accentColor: safeAccent,
          sealText: (template.sealText || 'VERIFIED 2026').trim().slice(0, 40),
          signerName: (template.signerName || '').trim().slice(0, 80),
          signerTitle: (template.signerTitle || '').trim().slice(0, 80),
          passingScore: Math.max(1, Math.min(100, Math.round(template.passingScore || 75))),
          updatedAt: serverTimestamp(),
        });
        showToast('Custom certificate & badge template saved');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, canAuthorCourses, myCourses, showToast]
  );

  const pendingApplicationsCount = allApplications.filter((a) => a.status === 'pending').length;
  const pendingOrgsCount = allOrganizations.filter((o) => o.status === 'pending').length;
  const pendingApprovalsCount = pendingApplicationsCount + pendingOrgsCount;

  return {
    isAdmin,
    myApplication,
    trainerStatus,
    isVerifiedTrainer,
    isAssignedOrgTrainer,
    assignedOrgs: activeAssignedOrgs,
    allApplications,
    pendingApplicationsCount,
    pendingOrgsCount,
    pendingApprovalsCount,
    publicCourses,
    myCourses,
    adminAllCourses,
    organization,
    orgLoaded,
    hasOrgProfile,
    isOrgOwner,
    orgTrainers,
    allOrganizations,
    myEnrollmentStatuses,
    refreshMyEnrollmentStatus,
    registerOrganization,
    updateOrganization,
    reviewOrganizationStatus,
    addOrgTrainer,
    updateOrgTrainerStatus,
    deleteOrgTrainer,
    submitApplication,
    reviewApplication,
    createCourse,
    updateCourse,
    assignCourseToOrg,
    deleteCourse,
    loadCourseVideos,
    addCourseVideo,
    updateCourseVideo,
    deleteCourseVideo,
    loadEnrollments,
    registerStudent,
    selfEnrollInCourse,
    reviewEnrollment,
    removeEnrollment,
    loadAttendance,
    saveAttendanceBatch,
    loadCourseQuiz,
    saveCourseQuiz,
    loadCertificateTemplate,
    saveCertificateTemplate,
  };
}

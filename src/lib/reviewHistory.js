/**
 * Review history — the shape the review cards read.
 *
 * Everything here is derived from the payload `getReviewWorkspace` already
 * returns for the signed-in viewer, so a person only ever sees the reviews
 * they participate in (my_summary) or, as a manager, the progress rows of
 * their own reports. No new read path, and no field the workspace withheld.
 */

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/** "Jan 1 – Dec 31, 2026" for the cycle's review period. */
export function periodLabel(cfg) {
  const start = cfg?.period_start ? new Date(cfg.period_start) : null;
  const end = cfg?.period_end ? new Date(cfg.period_end) : null;
  if (!start && !end) return "";
  if (start && end) {
    const sameYear = start.getFullYear() === end.getFullYear();
    const from = `${MONTHS[start.getMonth()]} ${start.getDate()}${
      sameYear ? "" : `, ${start.getFullYear()}`
    }`;
    const to = `${MONTHS[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
    return `${from} – ${to}`;
  }
  return formatDate(cfg.period_start || cfg.period_end);
}

/**
 * The stages one person's review moves through, with where it stands now.
 * Calibration and conversation only appear when the cycle actually uses them,
 * so the track never shows a stage the person will never reach.
 */
export function personStages(progress, cfg) {
  const config = cfg || {};
  const usesCalibration = (config.release_policy || "after_calibration") === "after_calibration";
  const usesConversation = config.require_conversation !== false;

  const items = [
    { id: "self", label: "Self review", done: !!progress?.self_submitted },
    { id: "manager", label: "Manager review", done: !!progress?.manager_submitted },
    ...(usesCalibration
      ? [{ id: "calibration", label: "Calibration", done: !!progress?.calibration_completed }]
      : []),
    ...(usesConversation
      ? [{ id: "conversation", label: "Conversation", done: !!progress?.conversation_completed }]
      : []),
    {
      id: "release",
      label: "Release",
      done: (progress?.release_status || "pending") !== "pending",
    },
  ];

  const currentIndex = items.findIndex((item) => !item.done);
  return items.map((item, index) => ({
    ...item,
    state: item.done ? "done" : index === currentIndex ? "current" : "upcoming",
  }));
}

const CURRENT_LABEL = {
  self: "Self review due",
  manager: "Manager review due",
  calibration: "In calibration",
  conversation: "Conversation due",
  release: "Ready to release",
};

/** The one-line status a list row carries, plus the tone its chip uses. */
export function reviewStatus(progress, cfg) {
  const release = progress?.release_status || "pending";
  if (release === "acknowledged") return { label: "Acknowledged", tone: "done" };
  if (release === "responded") return { label: "Response recorded", tone: "done" };
  if (release === "released") return { label: "Released", tone: "done" };

  const stages = personStages(progress, cfg);
  const current = stages.find((stage) => stage.state === "current");
  if (!current) return { label: "Complete", tone: "done" };
  return { label: CURRENT_LABEL[current.id] || "In progress", tone: "active" };
}

/** A review is overdue when the stage it is waiting on had a due date behind us. */
function isOverdue(progress, cfg) {
  const today = new Date().toISOString().slice(0, 10);
  if (!progress?.self_submitted) {
    const due = progress?.self_assessment_due || cfg?.self_assessment_due;
    if (due && due < today) return true;
  }
  if (progress?.self_submitted && !progress?.manager_submitted) {
    const due = progress?.manager_review_due || cfg?.manager_review_due;
    if (due && due < today) return true;
  }
  return false;
}

const byPeriodDesc = (a, b) => String(b.sortKey).localeCompare(String(a.sortKey));

/** Every cycle the viewer is reviewed in, newest period first. */
export function personalReviewRows(cycles) {
  return (cycles || [])
    .filter((cycle) => cycle?.my_summary)
    .map((cycle) => {
      const progress = cycle.my_summary.progress || {};
      const stages = personStages(progress, cycle.config);
      return {
        id: cycle.id,
        kind: "my",
        cycle,
        cycleTitle: cycle.title || "Review cycle",
        period: periodLabel(cycle.config),
        status: reviewStatus(progress, cycle.config),
        overdue: isOverdue(progress, cycle.config),
        stages,
        done: stages.filter((stage) => stage.done).length,
        total: stages.length,
        progress,
        summary: cycle.my_summary,
        cfg: cycle.config || {},
        selfTask: (cycle.my_tasks || []).find((task) => task.role === "self") || null,
        managerTask: (cycle.my_tasks || []).find((task) => task.role === "manager") || null,
        sortKey: cycle.config?.period_start || cycle.title || "",
      };
    })
    .sort(byPeriodDesc);
}

/** Every person in the leader's scope, across every cycle they can manage. */
export function teamReviewRows(cycles) {
  const rows = [];
  (cycles || []).forEach((cycle) => {
    if (!cycle?.can_manage) return;
    (cycle.progress_rows || []).forEach((row) => {
      const stages = personStages(row, cycle.config);
      rows.push({
        id: `${cycle.id}:${row.participant_id}`,
        kind: "team",
        cycle,
        cycleTitle: cycle.title || "Review cycle",
        period: periodLabel(cycle.config),
        employeeEmail: row.employee_email,
        employeeName: row.employee_name || row.employee_email,
        status: reviewStatus(row, cycle.config),
        overdue: isOverdue(row, cycle.config),
        stages,
        done: stages.filter((stage) => stage.done).length,
        total: stages.length,
        progress: row,
        cfg: cycle.config || {},
        managerTask:
          (cycle.my_tasks || []).find(
            (task) => task.participant_id === row.participant_id && task.role === "manager"
          ) || null,
        sortKey: cycle.config?.period_start || cycle.title || "",
      });
    });
  });
  return rows.sort(
    (a, b) => byPeriodDesc(a, b) || a.employeeName.localeCompare(b.employeeName)
  );
}

const FIELD_LABELS = {
  overall_rating: "Overall rating",
  strengths: "Strengths",
  improvements: "Improvements",
  development_goals: "Development goals",
  calibration_comments: "Calibration comments",
  comments: "Comments",
};

/** The submitted review's answers, in a stable, readable order. */
function submissionFields(responses, ratingSuffix = "") {
  if (!responses) return [];
  return Object.entries(FIELD_LABELS)
    .filter(([key]) => responses[key] != null && responses[key] !== "")
    .map(([key, label]) => ({
      label,
      value:
        key === "overall_rating" ? `${responses[key]}${ratingSuffix}` : String(responses[key]),
    }));
}

const rating = (value) => (value == null ? "Not rated" : `${value}/5`);

/**
 * The full record for one row — the same object the detail panel renders and
 * the PDF writes, so the download can never say more than the screen does.
 */
export function buildReviewRecord(entry) {
  if (!entry) return null;
  const cfg = entry.cfg || {};
  const progress = entry.progress || {};
  const stages = entry.stages || personStages(progress, cfg);
  const sections = [];

  if (entry.kind === "team") {
    sections.push({
      heading: "Ratings",
      entries: [
        { label: "Self review", value: rating(progress.self_rating) },
        { label: "Manager review", value: rating(progress.manager_rating) },
        {
          label: "Peer feedback",
          value:
            progress.peer_avg_rating != null
              ? `${progress.peer_avg_rating}/5 average · ${progress.peer_submitted} submitted`
              : progress.peer_feedback_withheld
              ? `${progress.peer_submitted} received · not shared with managers in this cycle`
              : `${progress.peer_submitted || 0} of ${progress.peer_required || 0} received`,
        },
        ...(progress.calibrated_rating != null
          ? [{ label: "Calibrated rating", value: rating(progress.calibrated_rating) }]
          : []),
        { label: "Final rating", value: rating(progress.final_rating) },
      ],
    });

    const task = entry.managerTask;
    sections.push({
      heading: "Your review of this person",
      entries: task?.submitted
        ? submissionFields(task.submitted_responses, "/5")
        : [{ label: "Status", value: task ? "Not submitted yet" : "Not assigned to you" }],
    });

    const peerList = task?.peer_feedback || [];
    sections.push({
      heading: "Peer feedback",
      entries: peerList.length
        ? peerList.map((peer, index) => ({
            label: peer.submitter_email || `Reviewer ${index + 1}`,
            value: [rating(peer.overall_rating), peer.strengths, peer.improvements]
              .filter(Boolean)
              .join(" · "),
          }))
        : [
            {
              label: "Status",
              value: task?.peer_feedback_withheld
                ? "Peer feedback exists but is not shared with managers in this cycle"
                : "No peer feedback received",
            },
          ],
    });
  } else {
    const summary = entry.summary || {};
    sections.push({
      heading: "Outcome",
      entries: [
        { label: "Final rating", value: rating(summary.final_rating) },
        {
          label: "Source",
          value:
            summary.final_rating_source === "calibrated"
              ? "Calibrated"
              : summary.final_rating_source
              ? "Manager review"
              : "Not released",
        },
        { label: "Released", value: formatDate(summary.final_released_at) || "Not released yet" },
        { label: "Acknowledged", value: formatDate(summary.acknowledged_at) || "Not yet" },
        ...(summary.disagreement
          ? [{ label: "Your response", value: "Disagreement recorded" }]
          : []),
        ...(summary.employee_response
          ? [{ label: "Your comments", value: summary.employee_response }]
          : []),
      ],
    });

    const selfTask = entry.selfTask;
    sections.push({
      heading: "Your self review",
      entries: selfTask?.submitted
        ? submissionFields(selfTask.submitted_responses, "/5")
        : [{ label: "Status", value: selfTask ? "Not submitted yet" : "Not part of this cycle" }],
    });

    sections.push({
      heading: "Manager review",
      entries: summary.manager_review
        ? submissionFields(summary.manager_review, "/5")
        : [{ label: "Status", value: "Not released to you yet" }],
    });

    const peers = summary.peer_feedback || [];
    sections.push({
      heading: "Peer feedback",
      entries: peers.length
        ? peers.map((peer, index) => ({
            label: peer.submitter_email || `Reviewer ${index + 1}`,
            value: [rating(peer.overall_rating), peer.strengths, peer.improvements]
              .filter(Boolean)
              .join(" · "),
          }))
        : [
            {
              label: "Status",
              value: cfg.peer_enabled ? "No peer feedback released" : "Not part of this cycle",
            },
          ],
    });

    if (summary.calibration_note) {
      sections.push({ heading: "Calibration", entries: [{ label: "Note", value: summary.calibration_note }] });
    }
  }

  sections.push({
    heading: "Conversation",
    entries: [
      {
        label: "Recorded",
        value: progress.conversation_completed
          ? formatDate(progress.conversation_completed_at) || "Recorded"
          : "Not yet",
      },
    ],
  });

  sections.push({
    heading: "Still open",
    entries: (progress.blockers || []).length
      ? progress.blockers.map((blocker) => ({ label: "Open item", value: blocker }))
      : [{ label: "Status", value: "Nothing outstanding" }],
  });

  return {
    heading: entry.cycleTitle,
    person: entry.kind === "team" ? entry.employeeName : "",
    period: entry.period,
    status: entry.status,
    stages,
    sections,
  };
}
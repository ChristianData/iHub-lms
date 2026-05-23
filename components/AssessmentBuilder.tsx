"use client";

import { useMemo, useState } from "react";
import { createAssessmentAction } from "@/app/assessments/actions";

type CourseOption = { id: string; label: string };
type Question = {
  id: number;
  prompt: string;
  points: number;
  options: string[];
  correctIndex: number;
  saved: boolean;
};

type InitialAssessment = {
  id: string;
  title: string;
  description: string;
  courseId: string;
  startDate: string | null;
  dueDate: string;
  status: string;
  questions: Array<{
    prompt: string;
    points: number;
    options: Array<{ text: string; isCorrect: boolean }>;
  }>;
};

function dateValue(date: string | null) {
  if (!date) return "";
  const parsed = new Date(date);
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function AssessmentBuilder({
  courses,
  initialAssessment
}: {
  courses: CourseOption[];
  initialAssessment?: InitialAssessment;
}) {
  const [questions, setQuestions] = useState<Question[]>(
    initialAssessment?.questions.map((question, index) => ({
      id: index + 1,
      prompt: question.prompt,
      points: question.points,
      options: question.options.map((option) => option.text),
      correctIndex: Math.max(0, question.options.findIndex((option) => option.isCorrect)),
      saved: true
    })) || []
  );
  const [preview, setPreview] = useState(false);
  const totals = useMemo(
    () => ({
      count: questions.length,
      points: questions.reduce((sum, question) => sum + Number(question.points || 0), 0)
    }),
    [questions]
  );

  function addQuestion() {
    setQuestions((current) => [
      ...current,
      {
        id: (current.at(-1)?.id || 0) + 1,
        prompt: "",
        points: 1,
        options: ["", ""],
        correctIndex: 0,
        saved: false
      }
    ]);
  }

  function updateQuestion(id: number, update: Partial<Question>) {
    setQuestions((current) =>
      current.map((question) => (question.id === id ? { ...question, ...update, saved: false } : question))
    );
  }

  function updateOption(id: number, optionIndex: number, value: string) {
    setQuestions((current) =>
      current.map((question) => {
        if (question.id !== id) return question;
        const options = [...question.options];
        options[optionIndex] = value;
        return { ...question, options, saved: false };
      })
    );
  }

  function removeOption(id: number, optionIndex: number) {
    setQuestions((current) =>
      current.map((question) => {
        if (question.id !== id || question.options.length <= 2) return question;
        const options = question.options.filter((_, index) => index !== optionIndex);
        const correctIndex = Math.min(question.correctIndex, options.length - 1);
        return { ...question, options, correctIndex, saved: false };
      })
    );
  }

  function validateQuestion(question: Question) {
    return question.prompt.trim() && question.options.filter(Boolean).length >= 2 && question.points > 0;
  }

  return (
    <form action={createAssessmentAction} className="card record-form">
      {initialAssessment ? <input name="assessmentId" type="hidden" value={initialAssessment.id} /> : null}
      <div className="record-header">
        <div>
          <span className="eyebrow">Assessment builder</span>
          <h1 className="page-title">Start New Assessment</h1>
        </div>
        <div className="row-actions">
          <span className="role-pill">{totals.count} questions</span>
          <span className="role-pill">{totals.points} points</span>
        </div>
      </div>

      <div className="record-grid">
        <label>Assessment title<input name="title" required defaultValue={initialAssessment?.title || ""} /></label>
        <label>
          Course
          <select name="courseId" required defaultValue={initialAssessment?.courseId || ""}>
            <option value="">Select course</option>
            {courses.map((course) => <option key={course.id} value={course.id}>{course.label}</option>)}
          </select>
        </label>
        <label>Start date/time<input name="startDate" type="datetime-local" defaultValue={dateValue(initialAssessment?.startDate || null)} /></label>
        <label>Due date/time<input name="dueDate" required type="datetime-local" defaultValue={dateValue(initialAssessment?.dueDate || null)} /></label>
        <label>
          Status
          <select name="status" required defaultValue={initialAssessment?.status || "OPEN"}>
            <option value="DRAFT">Draft</option>
            <option value="OPEN">Published</option>
          </select>
        </label>
      </div>
      <label className="course-select-block">
        Instructions
        <textarea name="description" required defaultValue={initialAssessment?.description || ""} />
      </label>

      <input name="questionCount" type="hidden" value={questions.length} />
      <div className="builder-list">
        {questions.map((question, questionIndex) => (
          <fieldset className="builder-block" key={question.id}>
            <legend>Question {questionIndex + 1}{question.saved ? " - saved" : ""}</legend>
            <input name={`question_${questionIndex}_optionCount`} type="hidden" value={question.options.length} />
            <textarea
              name={`question_${questionIndex}`}
              onChange={(event) => updateQuestion(question.id, { prompt: event.target.value })}
              placeholder="Question text"
              required
              value={question.prompt}
            />
            <input
              min="1"
              name={`question_${questionIndex}_points`}
              onChange={(event) => updateQuestion(question.id, { points: Number(event.target.value) })}
              required
              type="number"
              value={question.points}
            />
            <div className="option-grid">
              {question.options.map((option, optionIndex) => (
                <label className="choice-row" key={`${question.id}-${optionIndex}`}>
                  <input
                    checked={question.correctIndex === optionIndex}
                    name={`question_${questionIndex}_correct`}
                    onChange={() => updateQuestion(question.id, { correctIndex: optionIndex })}
                    required
                    type="radio"
                    value={optionIndex}
                  />
                  <span>Correct</span>
                  <input
                    name={`question_${questionIndex}_option_${optionIndex}`}
                    onChange={(event) => updateOption(question.id, optionIndex, event.target.value)}
                    placeholder={`Option ${optionIndex + 1}`}
                    required
                    value={option}
                  />
                  <button
                    className="button danger compact"
                    onClick={() => {
                      if (window.confirm("Are you sure you want to delete this answer option? This action cannot be undone.")) {
                        removeOption(question.id, optionIndex);
                      }
                    }}
                    type="button"
                  >
                    Remove
                  </button>
                </label>
              ))}
            </div>
            <div className="row-actions">
              <button
                className="button secondary compact"
                onClick={() => updateQuestion(question.id, { options: [...question.options, ""] })}
                type="button"
              >
                Add more options
              </button>
              <button
                className="button compact"
                disabled={!validateQuestion(question)}
                onClick={() => updateQuestion(question.id, { saved: true })}
                type="button"
              >
                Save Question
              </button>
              <button
                className="button danger compact"
                onClick={() => {
                  if (window.confirm("Are you sure you want to delete this question? This action cannot be undone.")) {
                    setQuestions((current) => current.filter((item) => item.id !== question.id));
                  }
                }}
                type="button"
              >
                Remove Question
              </button>
            </div>
          </fieldset>
        ))}
      </div>
      <div className="row-actions">
        <button className="button secondary" onClick={addQuestion} type="button">
          {questions.length ? "Add Another Question" : "Add Question"}
        </button>
        <button className="button secondary" onClick={() => setPreview((current) => !current)} type="button">
          Preview Assessment
        </button>
        <button className="button" disabled={!questions.length} name="submitStatus" type="submit" value="DRAFT">
          Save as Draft
        </button>
        <button className="button" disabled={!questions.length} name="submitStatus" type="submit" value="OPEN">
          Publish Assessment
        </button>
      </div>
      {preview ? (
        <section className="card">
          <h2>Preview</h2>
          {questions.map((question, index) => (
            <article className="builder-block" key={question.id}>
              <strong>{index + 1}. {question.prompt || "Untitled question"} ({question.points} pts)</strong>
              {question.options.filter(Boolean).map((option, optionIndex) => (
                <p key={option}>{optionIndex === question.correctIndex ? "Correct: " : ""}{option}</p>
              ))}
            </article>
          ))}
        </section>
      ) : null}
    </form>
  );
}

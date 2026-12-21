import React from 'react';

export const AboutProjectPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-5xl">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-medium text-violet-700">Project Architecture</p>
        <h1 className="mt-1 text-xl font-semibold text-slate-900">
          About EduPredict ML – Student Performance Prediction System
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          EduPredict ML is a modular full-stack educational analytics platform built to
          support early academic risk assessment and final examination grade prediction
          using supervised regression models trained on structured student records.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            01. Project Objective
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Provide educators and academic advisors with an interpretable dashboard that
            accepts demographic, behavioral, and prior examination indicators (G1, G2,
            study time, absences, past failures) to predict the final grade{' '}
            <span className="font-medium text-slate-800">G3 (0–20 scale)</span> and
            flag students who may benefit from timely academic support.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            02. Why Traditional Machine Learning
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Tabular educational prediction requires reproducible numeric outputs,
            verifiable error bounds (MAE, RMSE, R²), and transparent feature weights.
            Classical supervised learning pipelines avoid generative hallucinations and
            ensure deterministic inference across identical student records.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            03. Regression Algorithms
          </h2>
          <div className="space-y-2.5 text-sm text-slate-600">
            <div>
              <p className="font-medium text-slate-900">Linear Regression (OLS)</p>
              <p className="text-xs leading-relaxed text-slate-600">
                Serves as an interpretable baseline capturing linear relationships
                between continuous predictors (G1, G2, absences) and final grade G3.
              </p>
            </div>
            <div>
              <p className="font-medium text-slate-900">Random Forest Regressor</p>
              <p className="text-xs leading-relaxed text-slate-600">
                Ensemble of decision trees modeling non-linear interactions between
                attendance, study habits, family support, and prior failures while
                providing feature importance rankings.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            04. Dataset Source
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Planned training uses the{' '}
            <span className="font-medium text-slate-900">
              UCI Student Performance Dataset
            </span>{' '}
            collected by Paulo Cortez and Alice Silva (2008, University of Minho),
            covering 395 Mathematics and 649 Portuguese language secondary school
            student records across 33 attributes.
          </p>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          05. Technology Stack
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Frontend Interface</p>
            <ul className="mt-2 space-y-1 text-slate-700">
              <li>React 19 + TypeScript</li>
              <li>Vite Build Pipeline</li>
              <li>Tailwind CSS v4</li>
              <li>Recharts + Lucide React</li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Backend API</p>
            <ul className="mt-2 space-y-1 text-slate-700">
              <li>Python 3 + Flask</li>
              <li>Flask-CORS</li>
              <li>Modular Blueprint Routes</li>
              <li>Strict Input Validation</li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">ML Integration Layer</p>
            <ul className="mt-2 space-y-1 text-slate-700">
              <li>Scikit-learn Pipelines</li>
              <li>Pandas & NumPy</li>
              <li>Joblib Serialization</li>
              <li>Metrics JSON Summary</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-2.5">
        <h2 className="text-base font-semibold text-slate-900">
          06. Project Limitations & Scope
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600">
          <li>
            The UCI dataset reflects two Portuguese secondary schools (2005–2006) and
            may require recalibration before generalizing to other curricula or grading scales.
          </li>
          <li>
            Final grade predictions rely strongly on intermediate period grades (G1 and
            G2); early-semester predictions without G1/G2 require separate feature subsets.
          </li>
          <li>
            Predictions are unavailable until real Scikit-learn models are trained and
            exported as <code className="font-mono text-xs text-slate-800">.joblib</code>{' '}
            artifacts in <code className="font-mono text-xs text-slate-800">backend/models/</code>.
          </li>
        </ul>
      </section>
    </div>
  );
};

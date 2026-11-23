import type { ReviewStep } from "../lib/moderation";
import { STEP_STATE_LABEL } from "../lib/moderation";

/**
 * 三阶段审核的进度时间线。
 *
 * 之前后台只显示一个「人工」小标签，看不出前面两步是过了、跳过了还是拦下了；
 * 这里把每一步的状态、原因都摊开，左边竖线按状态染色。
 *
 * 类名用 vh-step-* 而不是 vh-progress-*，因为后者已被账单页的进度条占用。
 */
export function ModerationProgress({ steps }: { steps: ReviewStep[] }) {
  return (
    <ol className="vh-steps">
      {steps.map((step, index) => (
        <li className={`vh-step is-${step.state}`} key={step.key}>
          <span className="vh-step-dot" aria-hidden="true">
            {index + 1}
          </span>
          <div className="vh-step-body">
            <div className="vh-step-head">
              <span className="vh-step-title">{step.title}</span>
              <span className="vh-step-state">{STEP_STATE_LABEL[step.state]}</span>
            </div>
            <p className="vh-step-detail">{step.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

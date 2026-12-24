import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import PropTypes from "prop-types";
import {
  FaArrowTrendUp,
  FaBookOpen,
  FaCircleCheck,
  FaGraduationCap,
  FaXmark,
} from "react-icons/fa6";
import LOGO from "../assets/images/logo2.png";

const benefits = [
  { icon: FaBookOpen, label: "Learn with structure" },
  { icon: FaGraduationCap, label: "Build practical skills" },
  { icon: FaArrowTrendUp, label: "Keep your progress" },
];

const AuthPageFrame = ({
  eyebrow,
  title,
  description,
  brandTitle,
  brandDescription,
  children,
}) => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  return (
    <motion.main
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.45, ease: "easeOut" } }}
      exit={reduceMotion ? undefined : { opacity: 0 }}
      className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#faf5ff] px-3 py-4 text-white sm:px-8 sm:py-10"
    >
      <div className="pointer-events-none absolute -left-36 -top-40 h-[420px] w-[420px] rounded-full bg-violet-400/25 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-48 -right-24 h-[520px] w-[520px] rounded-full bg-fuchsia-400/20 blur-[150px]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.055] [background-image:linear-gradient(to_right,#7229ae_1px,transparent_1px),linear-gradient(to_bottom,#7229ae_1px,transparent_1px)] [background-size:32px_32px]" />

      <div className="relative z-10 grid w-full max-w-6xl overflow-hidden rounded-3xl border border-violet-100 bg-white shadow-[0_24px_70px_-32px_rgba(81,25,122,0.38)] sm:rounded-[2rem] lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#211233] via-[#35134d] to-[#571a63] p-10 lg:flex lg:flex-col lg:justify-between lg:gap-12 xl:p-12">
          <div className="pointer-events-none absolute -right-28 -top-24 h-80 w-80 rounded-full bg-violet-500/40 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-fuchsia-500/25 blur-[100px]" />
          <div className="pointer-events-none absolute right-[-100px] top-[38%] h-[360px] w-[360px] rounded-full border border-white/[0.06]" />
          <div className="pointer-events-none absolute right-[-48px] top-[43%] h-[250px] w-[250px] rounded-full border border-white/[0.07]" />

          <div className="relative z-10">
            <Link
              to="/"
              aria-label="T.O Analytics home"
              className="inline-flex rounded-2xl bg-white p-3 shadow-xl shadow-black/20"
            >
              <img
                src={LOGO}
                alt="T.O Analytics"
                className="h-12 w-auto rounded-lg object-contain"
              />
            </Link>

            <div className="mt-16 max-w-lg">
              <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-fuchsia-200">
                T.O Analytics · Your next chapter
              </p>
              <h2 className="mt-5 text-5xl font-black leading-[1.06] tracking-tight [text-wrap:balance] xl:text-[3.5rem]">
                {brandTitle}
              </h2>
              <p className="mt-6 max-w-md text-base leading-7 text-violet-100 xl:text-lg xl:leading-8">
                {brandDescription}
              </p>
            </div>
          </div>

          <div className="relative z-10 grid gap-3">
            {benefits.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-4 rounded-2xl border border-white/[0.09] bg-white/[0.055] px-4 py-3.5 backdrop-blur-xl"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-300/10 text-fuchsia-200">
                  <Icon aria-hidden="true" />
                </span>
                <span className="flex-1 text-sm font-semibold text-white/85">
                  {label}
                </span>
                <FaCircleCheck
                  aria-hidden="true"
                  className="text-sm text-fuchsia-200/75"
                />
              </div>
            ))}
          </div>
        </aside>

        <div className="relative bg-white px-6 pb-8 pt-7 text-slate-950 sm:px-10 sm:pb-10 sm:pt-9 lg:px-12 lg:py-12 xl:px-14">
          <div className="mb-7 flex min-h-10 items-center lg:absolute lg:right-8 lg:top-8 lg:mb-0 xl:right-10 xl:top-10">
            <Link to="/" className="inline-flex lg:hidden" aria-label="T.O Analytics home">
              <img src={LOGO} alt="T.O Analytics" className="h-10 w-auto max-w-[9rem] object-contain" />
            </Link>
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="ml-auto flex h-10 w-10 items-center justify-center rounded-full bg-violet-50 text-violet-800 transition hover:bg-violet-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
            >
              <FaXmark aria-hidden="true" />
            </button>
          </div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }}
            className="mx-auto w-full max-w-md"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-3.5 py-2 text-violet-900">
              <FaCircleCheck aria-hidden="true" className="text-violet-700" />
              <span className="text-[11px] font-extrabold uppercase tracking-[0.17em]">
                {eyebrow}
              </span>
            </div>
            <h1 className="mt-5 text-[2.65rem] font-black leading-none tracking-tight text-[#211233] sm:text-5xl">
              {title}
            </h1>
            <p className="mt-4 text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
              {description}
            </p>

            <div className="mt-7">{children}</div>
          </motion.div>
        </div>
      </div>
    </motion.main>
  );
};

AuthPageFrame.propTypes = {
  eyebrow: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  brandTitle: PropTypes.string.isRequired,
  brandDescription: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
};

export default AuthPageFrame;

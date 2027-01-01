import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStateContext } from "../context/ContextProvider";
import { cookieAuthApi } from "../lib/cookieAuth";
import { learningInsightsEnabled } from "../lib/learningInsightsFlag";

const QuizResults = () => {
  const { token, user, authLoading } = useStateContext();
  const userEmail = user?.email || "";
 const [darkMode, setDarkMode] = useState(false);
 useEffect(() => {
  document.documentElement.classList.toggle("dark", darkMode);
}, [darkMode]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return undefined;
    if (!token || !userEmail) {
      setResults([]);
      setLoading(false);
      return undefined;
    }
    let active = true;
    const fetchResults = async () => {
      try {
        const { data } = await cookieAuthApi.get(`/api/quiz/my-scores/${encodeURIComponent(userEmail)}`);
        if (active) setResults(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Error fetching results:", err);
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    setLoading(true);
    fetchResults();
    return () => { active = false; };
  }, [authLoading, token, userEmail]);

  if (authLoading) return <div className="min-h-screen p-6 text-center">Loading your session…</div>;
  if (!token || !userEmail) return <div className="min-h-screen p-6 text-center">Sign in to view your quiz results.</div>;
  const insightsLink = learningInsightsEnabled && (
    <Link className="text-blue-600 dark:text-blue-300 underline" to="/dashboard/learning-insights">
      My Learning Insights
    </Link>
  );

  if (loading)
    return (
      <div className="text-center text-white p-4">
        Loading your past test scores...
      </div>
    );

  if (!results.length)
    return (
      <div className="text-center p-6 mt-20 min-h-screen md:pt-32">
        <h2 className="text-xl font-bold mb-2">No Quiz Attempts Found 😅</h2>
        <p>Take your first Splunk test to see your results here.</p>
        {insightsLink}
      </div>
    );

 return (
  <div className="min-h-screen bg-gray-100 dark:bg-gray-950 text-gray-900 dark:text-gray-100 py-6">

    {/* HEADER */}
    <div className="max-w-7xl mx-auto mb-6 px-4">
      <div className="dashboard-topbar bg-white dark:bg-gray-900 rounded-2xl p-6 shadow flex items-center justify-between">

        <div>
          <h1 className="text-2xl font-bold">
            Quiz Results
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            View all your past test performances
          </p>
          {insightsLink}
        </div>

        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-600 dark:text-gray-300">
            {userEmail}
          </div>


          <button
            onClick={() => setDarkMode(!darkMode)}
            className="px-3 py-1 rounded text-sm 
            bg-gray-200 text-gray-800 dark:bg-gray-800 dark:text-white"
          >
            {darkMode ? "Light" : "Dark"}
          </button>
        </div>

      </div>
    </div>

    {/* EMPTY STATE */}
    {!results.length && (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold mb-2 text-gray-700 dark:text-gray-200">
          No Quiz Attempts Yet
        </h2>
        <p className="text-gray-500 dark:text-gray-400">
          Take your first quiz to see your performance here.
        </p>
      </div>
    )}

    {/* RESULTS */}
    {results.length > 0 && (
      <div className="max-w-5xl mx-auto px-4">

        {/* STATS BAR */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow">
            <h3 className="text-sm text-gray-500">Total Attempts</h3>
            <p className="text-2xl font-bold">{results.length}</p>
          </div>

          <div className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow">
            <h3 className="text-sm text-gray-500">Highest Score</h3>
            <p className="text-2xl font-bold">
              {Math.max(...results.map(r => r.score))}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow">
            <h3 className="text-sm text-gray-500">Average Score</h3>
            <p className="text-2xl font-bold">
              {Math.round(
                results.reduce((acc, r) => acc + Number(r.score), 0) / results.length
              )}
            </p>
          </div>
        </div>

        {/* TABLE */}
        <div className="bg-white dark:bg-gray-900 rounded-xl shadow overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 dark:bg-gray-800 text-left">
              <tr>
                <th className="p-3">#</th>
                <th className="p-3">Test Name</th>
                <th className="p-3">Score</th>
                <th className="p-3">Total</th>
                <th className="p-3">Performance</th>
                <th className="p-3">Date</th>
              </tr>
            </thead>

            <tbody>
              {results.map((r, index) => {
                const total = Number(r.totalQuestions) || 0;
                const score = Number(r.score) || 0;
                const percentage = total ? Math.round((score / total) * 100) : 0;

                let statusColor = "text-red-500";
                let statusText = "Needs Work";

                if (percentage >= 70) {
                  statusColor = "text-green-500";
                  statusText = "Excellent";
                } else if (percentage >= 50) {
                  statusColor = "text-yellow-500";
                  statusText = "Average";
                }

                const date = r.dateTaken
                  ? new Date(r.dateTaken).toLocaleString()
                  : "N/A";

                return (
                  <tr
                    key={index}
                    className="border-b border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition"
                  >
                    <td className="p-3">{index + 1}</td>
                    <td className="p-3">{r.testName || "Untitled Test"}</td>

                    <td className="p-3 font-semibold">
                      {score}/{total}
                    </td>

                    <td className="p-3">{percentage}%</td>

                    <td className={`p-3 font-medium ${statusColor}`}>
                      {statusText}
                    </td>

                    <td className="p-3 text-gray-500 dark:text-gray-400">
                      {date}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    )}

  </div>
);

};

export default QuizResults;


// import { useEffect, useState } from "react";

// const QuizResults = () => {
//   const api = import.meta.env.VITE_HOME_OO;
//   const storedUser = localStorage.getItem("user");
//   let userEmail = "";

//   try {
//     const parsed = JSON.parse(storedUser);
//     userEmail = parsed?.email || parsed?.username || "";
//   } catch {
//     userEmail = storedUser || "";
//   }

//   const [results, setResults] = useState([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     const fetchResults = async () => {
//       try {
//         const res = await fetch(`${api}/api/quiz/my-scores/${userEmail}`);
//         const data = await res.json();
//         console.log(data);

//         if (!Array.isArray(data)) {
//           console.warn("Expected an array but got:", data);
//           setResults([]);
//           return;
//         }

//         // filter results by user email
//         const userResults = data.filter(
//           (r) => r.username?.toLowerCase() === userEmail.toLowerCase()
//         );
//         setResults(userResults.reverse()); // latest first
//       } catch (err) {
//         console.error("Error fetching results:", err);
//       } finally {
//         setLoading(false);
//       }
//     };

//     if (userEmail) fetchResults();
//   }, [userEmail]);

//   if (loading)
//     return (
//       <div className="text-center text-white p-4">
//         Loading your past test scores...
//       </div>
//     );

//   if (!results.length)
//     return (
//       <div className="text-center p-6 mt-20 min-h-screen md:pt-32">
//         <h2 className="text-xl font-bold mb-2">No Quiz Attempts Found 😅</h2>
//         <p>Take your first Splunk test to see your results here.</p>
//       </div>
//     );

//   return (
//     <div className="p-6 bg-gray-900 text-white rounded-lg max-w-3xl mx-auto mt-20 shadow-xl">
//       <h2 className="text-2xl font-bold mb-6 text-center text-indigo-400">
//         Your Past Quiz Scores 🧠
//       </h2>

//       <table className="w-full border-collapse">
//         <thead>
//           <tr className="bg-gray-800 text-left">
//             <th className="p-2 border-b border-gray-700">#</th>
//             <th className="p-2 border-b border-gray-700">Date</th>
//             <th className="p-2 border-b border-gray-700">Score</th>
//             <th className="p-2 border-b border-gray-700">Total Questions</th>
//             <th className="p-2 border-b border-gray-700">Percentage</th>
//           </tr>
//         </thead>
//         <tbody>
//           {results.map((r, index) => {
//             const total = Number(r.totalQuestions) || 0;
//             const score = Number(r.score) || 0;
//             const percentNum = total > 0 ? (score / total) * 100 : 0;
//             const percent = percentNum.toFixed(1);
//             const date = r.dateTaken
//               ? new Date(r.dateTaken).toLocaleString()
//               : "N/A";

//             // ✅ Dynamic color thresholds
//             let colorClass = "text-red-400";
//             if (percentNum >= 70) colorClass = "text-green-400";
//             else if (percentNum >= 50) colorClass = "text-yellow-400";

//             return (
//               <tr key={index} className="hover:bg-gray-800 transition-colors">
//                 <td className="p-2 border-b border-gray-700">{index + 1}</td>
//                 <td className="p-2 border-b border-gray-700">{date}</td>
//                 <td className="p-2 border-b border-gray-700">{score}</td>
//                 <td className="p-2 border-b border-gray-700">{total}</td>
//                 <td
//                   className={`p-2 border-b border-gray-700 font-bold ${colorClass}`}
//                 >
//                   {percent}
//                 </td>
//               </tr>
//             );
//           })}
//         </tbody>
//       </table>
//     </div>
//   );
// };

// export default QuizResults;





// const rawUser = localStorage.getItem("user");
  // let user = null;
  // try {
  //   user = JSON.parse(rawUser);
  // } catch {
  //   user = { email: rawUser };
  // }
  // const userEmail = user?.email || "";



  //   const handleSubmit = async () => {
//     let correctCount = 0;
//     const missed = [];

//     questions.forEach((q, index) => {
//       const userAnswer = answers[index];
//       const correctAnswers = Array.isArray(q.correct) ? q.correct : [q.correct];

//       if (correctAnswers.includes(userAnswer)) {
//         correctCount++;
//       } else {
//         missed.push({
//           question: q.question,
//           selected: userAnswer || "No answer",
//           correct: correctAnswers.join(", "),
//         });
//       }
//     });

//     const totalQuestions = questions.length;
//     const calculatedScore = Math.round((correctCount / totalQuestions) * 100);

//     setScore(calculatedScore);
//     setMissedQuestions(missed);
//     setSubmitted(true);

//     // ✅ Save result to backend
//     try {
//       await fetch("http://localhost:8000/api/quiz/save", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           username: userEmail,
//           testName: data.title || "Unknown Quiz",
//           score: calculatedScore,
//           totalQuestions,
//           missedQuestions: missed,
//         }),
//       });
//     } catch (err) {
//       console.error("Error saving quiz result:", err);
//     }
//   };

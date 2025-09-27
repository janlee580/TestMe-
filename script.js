const subjectScreen = document.getElementById("subject-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");
const questionText = document.getElementById("question-text");
const answersContainer = document.getElementById("answers-container");
const currentQuestionSpan = document.getElementById("current-question");
const totalQuestionsSpan = document.getElementById("total-questions");
const scoreSpan = document.getElementById("score");
const finalScoreSpan = document.getElementById("final-score");
const maxScoreSpan = document.getElementById("max-score");
const resultMessage = document.getElementById("result-message");
const restartButton = document.getElementById("restart-btn");
const chooseSubjectButton = document.getElementById("choose-subject-btn");
const progressBar = document.getElementById("progress");
const timerSpan = document.getElementById("timer");
const explanationDiv = document.getElementById("explanation");
const darkToggle = document.getElementById("dark-toggle");
const correctSound = document.getElementById("correct-sound");
const wrongSound = document.getElementById("wrong-sound");
const timeupSound = document.getElementById("timeup-sound");
const tickSound = document.getElementById("tick-sound");
const difficultyScreen = document.getElementById("difficulty-screen");
const difficultyButtons = document.querySelectorAll(".difficulty-btn");
const chooseDifficultyButton = document.getElementById("choose-difficulty-btn");
const startScreen = document.getElementById("start-screen");
const startBtn = document.getElementById("start-btn");

// Start button → go to subject selection
startBtn.addEventListener("click", () => {
  startScreen.classList.remove("active");
  subjectScreen.classList.add("active");
});

// === Question Bank (10 each) ===
let subjects = {
  math: 19,       // Open Trivia DB category IDs
  science: 17,
  history: 23,
  geography: 22,
  sports: 21,
  english: 10,    // General Knowledge (closest)
  technology: 18  // Computers
};

let currentQuestions = [];
let currentSubject = "";
let currentQuestionIndex = 0;
let score = 0;
let timer, timeLeft = 15;
let currentDifficulty = "easy";

difficultyButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    currentDifficulty = btn.dataset.difficulty;

    difficultyScreen.classList.remove("active");
    quizScreen.classList.add("active");

    startQuiz(currentSubject, currentDifficulty);
  });
});



// Load quiz questions from API
function loadQuestions(subject, callback) {
  const categoryId = subjects[subject];
  const url = `https://opentdb.com/api.php?amount=10&category=${categoryId}&difficulty=${currentDifficulty}&type=multiple`;

  fetch(url)
    .then(res => res.json())
    .then(data => {
      currentQuestions = data.results.map(q => {
        let answers = [...q.incorrect_answers.map(a => ({ text: decodeHTML(a), correct: false }))];
        answers.push({ text: decodeHTML(q.correct_answer), correct: true });

        return {
          question: decodeHTML(q.question),
          answers: shuffleArray(answers),
          explanation: `Correct Answer: ${decodeHTML(q.correct_answer)}`
        };
      });
      callback();
    })
    .catch(err => {
      console.error("Failed to load questions:", err);
      alert("Could not load questions. Try again later!");
    });
}


// Decode HTML entities (API sometimes returns &quot;, &amp;)
function decodeHTML(html) {
  const txt = document.createElement("textarea");
  txt.innerHTML = html;
  return txt.value;
}

const subjectButtonsContainer = document.getElementById("subject-buttons");

function renderSubjectButtons() {
  subjectButtonsContainer.innerHTML = "";
  for (const subject in subjects) {
    const btn = document.createElement("button");
    btn.textContent = subject.charAt(0).toUpperCase() + subject.slice(1);
    btn.classList.add("subject-btn");
    btn.dataset.subject = subject;
    btn.addEventListener("click", () => {
      currentSubject = subject;
      subjectScreen.classList.remove("active");
      difficultyScreen.classList.add("active");
    });
    subjectButtonsContainer.appendChild(btn);
  }
}


// Initial render of subject buttons
renderSubjectButtons();

// === Event Listeners ===

darkToggle.addEventListener("change", () => {
  document.body.classList.toggle("dark-mode", darkToggle.checked);
});

restartButton.addEventListener("click", () => startQuiz(currentSubject));
chooseSubjectButton.addEventListener("click", () => {
  resultScreen.classList.remove("active");
  subjectScreen.classList.add("active");
});

chooseDifficultyButton.addEventListener("click", () => {
  resultScreen.classList.remove("active");
  difficultyScreen.classList.add("active");
});


// === Functions ===
function startQuiz(subject, difficulty) {
  currentSubject = subject;
  currentDifficulty = difficulty;
  currentQuestionIndex = 0;
  score = 0;
  scoreSpan.textContent = 0;

  resultScreen.classList.remove("active");
  quizScreen.classList.add("active");

  loadQuestions(subject, () => {
    totalQuestionsSpan.textContent = currentQuestions.length;
    maxScoreSpan.textContent = currentQuestions.length;
    showQuestion();
  });
}



function showQuestion() {
  clearInterval(timer);
  timeLeft = 10;
  timerSpan.textContent = timeLeft;

  const q = currentQuestions[currentQuestionIndex];
  currentQuestionSpan.textContent = currentQuestionIndex + 1;
  progressBar.style.width = (currentQuestionIndex / currentQuestions.length) * 100 + "%";
  questionText.textContent = q.question;
  explanationDiv.classList.add("hidden");

  answersContainer.innerHTML = "";
  shuffleArray([...q.answers]).forEach(ans => {
    const btn = document.createElement("button");
    btn.textContent = ans.text;
    btn.classList.add("answer-btn");
    btn.dataset.correct = ans.correct;
    btn.addEventListener("click", selectAnswer);
    answersContainer.appendChild(btn);
  });

  startTimer();
}

function selectAnswer(e) {
  clearInterval(timer);
  const btn = e.target;
  const isCorrect = btn.dataset.correct === "true";

  [...answersContainer.children].forEach(b => {
    if (b.dataset.correct === "true") b.classList.add("correct");
    else if (b === btn) b.classList.add("incorrect");
  });

  if (isCorrect) { score++; scoreSpan.textContent = score; playSound(correctSound); }
  else playSound(wrongSound);

  explanationDiv.textContent = currentQuestions[currentQuestionIndex].explanation;
  explanationDiv.classList.remove("hidden");

  setTimeout(() => {
    currentQuestionIndex++;
    if (currentQuestionIndex < currentQuestions.length) showQuestion();
    else showResults();
  }, 2000);
}

function showResults() {
  quizScreen.classList.remove("active");
  resultScreen.classList.add("active");
  finalScoreSpan.textContent = score;
  const percentage = (score / currentQuestions.length) * 100;
  if (percentage >= 80) resultMessage.textContent = "🎉 Excellent!";
  else if (percentage >= 50) resultMessage.textContent = "Good effort!";
  else resultMessage.textContent = "Keep practicing!";
}

function startTimer() {
  timer = setInterval(() => {
    timeLeft--;
    timerSpan.textContent = timeLeft;

    // Play tick sound in the last 3 seconds
    if (timeLeft <= 5 && timeLeft > 0) {
      playSound(tickSound);
    }

    if (timeLeft <= 0) {
      clearInterval(timer);
      autoSubmit();
    }
  }, 1000);
}


function autoSubmit() {
  [...answersContainer.children].forEach(b => {
    if (b.dataset.correct === "true") b.classList.add("correct");
  });

  playSound(timeupSound); // 🔊 Play beep when time runs out

  explanationDiv.textContent = "⏰ Time’s up! " + currentQuestions[currentQuestionIndex].explanation;
  explanationDiv.classList.remove("hidden");

  setTimeout(() => {
    currentQuestionIndex++;
    if (currentQuestionIndex < currentQuestions.length) showQuestion();
    else showResults();
  }, 2000);
}


function shuffleArray(arr) { return arr.sort(() => Math.random() - 0.5); }


function playSound(sound) {
  sound.currentTime = 0; // rewind to start
  const playPromise = sound.play();
  if (playPromise !== undefined) {
    playPromise.catch(error => {
      console.warn("Audio play failed:", error);
    });
  }
}


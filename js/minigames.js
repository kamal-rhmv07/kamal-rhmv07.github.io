(() => {
  const modal = document.querySelector("#mini-game-modal");
  const content = document.querySelector("#mini-game-content");
  if (!modal || !content) {
    throw new Error("The mini-game modal is missing from ada.html.");
  }

  let activeGame = null;
  let activeCompletion = null;
  let buttonHandler = null;
  let selectedAnswer = 0;
  let selectedQuestion = 0;
  let examInputReadyAt = 0;
  let examError = "";
  // The first answer of each question is the correct one; the order is shuffled when shown.
  const exams = [
    {
      question: "What's the first thing you must do at the Welcome Center?",
      answers: ["Scan your student card", "Buy plov", "Take a nap"],
      hint: "Hint: the turnstiles won't open without your card. Plov comes later!"
    },
    {
      question: "Where can you get plov in Building B?",
      answers: ["The canteen on Floor -1", "The MakerSpace", "The roof"],
      hint: "Hint: follow the delicious smell downstairs. It's the canteen!"
    },
    {
      question: "Which CPU would Kamal never put in a gaming PC in 2026?",
      answers: ["Intel Core i9-14900K 💀", "AMD Ryzen 7 9850X3D", "Both are fine"],
      hint: "Hint: Kamal's dream build uses the Ryzen 7 9850X3D, so one of these is a bad idea."
    }
  ];
  let shuffledAnswers = [];

  // Fisher-Yates shuffle of the current question's answers, remembering the correct one.
  const prepareQuestion = () => {
    shuffledAnswers = exams[selectedQuestion].answers.map((text, index) => ({ text, correct: index === 0 }));
    for (let i = shuffledAnswers.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledAnswers[i], shuffledAnswers[j]] = [shuffledAnswers[j], shuffledAnswers[i]];
    }
  };

  const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);

  const show = (game, onComplete = null) => {
    activeGame = game;
    activeCompletion = onComplete;
    modal.hidden = false;
  };

  const hide = () => {
    modal.hidden = true;
    content.replaceChildren();
    activeGame = null;
    activeCompletion = null;
    if (buttonHandler) {
      content.removeEventListener("click", buttonHandler);
      buttonHandler = null;
    }
  };

  const finish = (onComplete, result) => {
    hide();
    onComplete(result);
  };

  const wireButtons = (handler) => {
    if (buttonHandler) {
      content.removeEventListener("click", buttonHandler);
    }
    buttonHandler = handler;
    content.addEventListener("click", handler);
  };

  const openLogic = (onComplete) => {
    const rounds = [
      { gate: "NOT", goal: "Light the LED using the NOT gate.", correct: (a) => !a, usesB: false },
      { gate: "AND", goal: "Light the LED using the AND gate.", correct: (a, b) => a && b, usesB: true },
      { gate: "OR", goal: "Light the LED using the OR gate.", correct: (a, b) => a || b, usesB: true }
    ];
    let round = 0;
    let a = true;
    let b = false;
    let solved = false;

    const render = (message = "") => {
      const current = rounds[round];
      const led = current.correct(a, b);
      content.innerHTML = `
        <h2>Logic Gates · Round ${round + 1} / 3</h2>
        <p>${current.goal}</p>
        <div class="breadboard" aria-hidden="true">${Array.from({ length: 32 }, (_, index) =>
          `<span class="${index % 8 === 3 ? "wire" : ""}"></span>`).join("")}</div>
        <div class="switch-row"><span>Switch A</span><button type="button" data-action="toggle-a" ${solved ? "disabled" : ""}>${a ? "ON" : "OFF"}</button></div>
        ${current.usesB ? `<div class="switch-row"><span>Switch B</span><button type="button" data-action="toggle-b" ${solved ? "disabled" : ""}>${b ? "ON" : "OFF"}</button></div>` : ""}
        <p>Gate: ${current.gate} <span class="led ${led ? "is-on" : ""}" aria-label="LED ${led ? "on" : "off"}"></span> ${led ? "LED ON" : "LED OFF"}</p>
        <p class="game-status" aria-live="polite">${message}</p>
        ${solved ? `<div class="mini-game-buttons"><button type="button" data-action="continue">${round === 2 ? "Badge earned: Logic Gates 🔌" : "Correct! Continue"}</button></div>` : ""}
      `;
    };

    render();
    show("logic", onComplete);
    wireButtons((event) => {
      const action = event.target.closest("button")?.dataset.action;
      if (activeGame !== "logic" || !action || solved) {
        if (activeGame === "logic" && action === "continue" && solved) {
          if (round < 2) {
            round += 1;
            a = false;
            b = false;
            solved = false;
            render();
          } else {
            finish(onComplete, "logic");
          }
        }
        return;
      }
      if (action === "toggle-a") a = !a;
      if (action === "toggle-b") b = !b;
      solved = rounds[round].correct(a, b);
      render(solved ? "Correct! The output matches the gate." : "");
    });
  };

  const openRobotics = (onComplete) => {
    let baseSpeed = 15;
    let turnPower = 25;
    let running = false;
    let message = "Tune the robot, then run a lap around the line.";

    const render = (success = false) => {
      content.innerHTML = `
        <h2>Robotics · Line Follower</h2>
        <div class="robot-track" aria-label="Oval line-following course"><span class="robot-sprite ${success ? "is-lap" : ""}"></span></div>
        <div class="slider-row"><label for="base-speed">BASE_SPEED</label><input id="base-speed" type="range" min="5" max="40" value="${baseSpeed}" ${running ? "disabled" : ""}><span class="slider-value">${baseSpeed}</span></div>
        <div class="slider-row"><label for="turn-power">TURN_POWER</label><input id="turn-power" type="range" min="5" max="50" value="${turnPower}" ${running ? "disabled" : ""}><span class="slider-value">${turnPower}</span></div>
        <p class="game-status" aria-live="polite">${escapeHtml(message)}</p>
        <div class="mini-game-buttons">
          ${success ? `<button type="button" data-action="continue">Badge earned: Robotics 🤖</button>` : `<button type="button" data-action="run" ${running ? "disabled" : ""}>${running ? "Running…" : "RUN"}</button>`}
        </div>
      `;
      content.querySelector("#base-speed").addEventListener("input", (event) => {
        baseSpeed = Number(event.target.value);
        event.target.nextElementSibling.textContent = String(baseSpeed);
      });
      content.querySelector("#turn-power").addEventListener("input", (event) => {
        turnPower = Number(event.target.value);
        event.target.nextElementSibling.textContent = String(turnPower);
      });
    };

    render();
    show("robotics", onComplete);
    wireButtons((event) => {
      const action = event.target.closest("button")?.dataset.action;
      if (activeGame !== "robotics" || !action) return;
      if (action === "continue") {
        finish(onComplete, "robotics");
        return;
      }
      if (action !== "run" || running) return;
      running = true;
      render();
      window.setTimeout(() => {
        if (activeGame !== "robotics") return;
        running = false;
        if (baseSpeed > 20) {
          message = "Too fast! Try a lower BASE_SPEED.";
        } else if (baseSpeed < 10) {
          message = "Too slow! Try a higher BASE_SPEED.";
        } else if (turnPower < 20) {
          message = "The robot missed the curve. Increase TURN_POWER.";
        } else if (turnPower > 30) {
          message = "The robot zigzagged. Lower TURN_POWER.";
        } else {
          message = "Lap complete! Badge earned: Robotics 🤖";
          render(true);
          return;
        }
        render();
      }, 1500);
    });
  };

  const openHourAI = (onComplete) => {
    let level = 1;
    let program = [];
    let running = false;
    let robot = { x: 0, y: 4, direction: 1 };
    let message = "Build a program to reach the star.";
    let succeeded = false;
    const goals = [{ x: 3, y: 4 }, { x: 3, y: 1 }];
    const startStates = [{ x: 0, y: 4, direction: 1 }, { x: 0, y: 4, direction: 0 }];

    const expandProgram = () => {
      const expanded = [];
      program.forEach((command) => {
        if (command === "repeat") {
          const previous = expanded[expanded.length - 1];
          if (previous) expanded.push(previous, previous);
        } else {
          expanded.push(command);
        }
      });
      return expanded;
    };

    const render = () => {
      const goal = goals[level - 1];
      const cells = [];
      for (let y = 0; y < 5; y += 1) {
        for (let x = 0; x < 5; x += 1) {
          const isPath = level === 1 ? y === 4 && x <= goal.x : y === 1 && x <= goal.x || x === 0 && y >= goal.y;
          let icon = "";
          if (robot.x === x && robot.y === y) icon = ["▲", "▶", "▼", "◀"][robot.direction];
          if (goal.x === x && goal.y === y) icon = "★";
          cells.push(`<span class="ai-cell ${isPath ? "is-path" : ""}">${icon}</span>`);
        }
      }
      const label = { forward: "Move forward", left: "Turn left", right: "Turn right", repeat: "Repeat 2x" };
      content.innerHTML = `
        <h2>Hour of AI · Level ${level} / 2</h2>
        <p>Help the robot reach the star. Repeat adds two more of the previous block.</p>
        <div class="ai-board" aria-label="5 by 5 robot grid">${cells.join("")}</div>
        <p class="ai-program" aria-live="polite">${program.length ? program.map((block) => escapeHtml(label[block])).join(" · ") : "Your program is empty."}</p>
        <div class="mini-game-buttons">
          <button type="button" data-block="forward" ${running || succeeded ? "disabled" : ""}>Move forward</button>
          <button type="button" data-block="left" ${running || succeeded ? "disabled" : ""}>Turn left</button>
          <button type="button" data-block="right" ${running || succeeded ? "disabled" : ""}>Turn right</button>
          <button type="button" data-block="repeat" ${running || succeeded ? "disabled" : ""}>Repeat 2x</button>
        </div>
        <p class="game-status">${escapeHtml(message)}</p>
        <div class="mini-game-buttons">
          ${succeeded ? `<button type="button" data-action="continue">${level === 1 ? "Next level" : "Badge earned: Hour of AI 🎓"}</button>` : `
            <button type="button" data-action="run" ${running || !program.length ? "disabled" : ""}>RUN</button>
            <button type="button" data-action="clear" ${running ? "disabled" : ""}>Clear</button>`}
        </div>
      `;
    };

    const execute = async () => {
      running = true;
      message = "Running the program…";
      render();
      for (const command of expandProgram()) {
        await new Promise((resolve) => window.setTimeout(resolve, 300));
        if (activeGame !== "ai") return;
        if (command === "left") robot.direction = (robot.direction + 3) % 4;
        if (command === "right") robot.direction = (robot.direction + 1) % 4;
        if (command === "forward") {
          const movement = [[0, -1], [1, 0], [0, 1], [-1, 0]][robot.direction];
          robot.x += movement[0];
          robot.y += movement[1];
        }
        if (robot.x < 0 || robot.x > 4 || robot.y < 0 || robot.y > 4) {
          running = false;
          message = "The robot left the grid. Clear the program and try again.";
          render();
          return;
        }
        render();
      }
      running = false;
      const goal = goals[level - 1];
      succeeded = robot.x === goal.x && robot.y === goal.y;
      message = succeeded ? (level === 1 ? "Great job! The robot found the star." : "Thank you, teacher! Badge earned: Hour of AI 🎓") : "Not quite. Clear the program and try a new route.";
      render();
    };

    render();
    show("ai", onComplete);
    wireButtons((event) => {
      if (activeGame !== "ai") return;
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.block && !running && !succeeded) {
        program.push(button.dataset.block);
        render();
      } else if (button.dataset.action === "clear" && !running) {
        program = [];
        robot = { ...startStates[level - 1] };
        message = "Program cleared. Try another route.";
        render();
      } else if (button.dataset.action === "run" && !running && !succeeded) {
        execute();
      } else if (button.dataset.action === "continue" && succeeded) {
        if (level === 1) {
          level = 2;
          program = [];
          robot = { ...startStates[1] };
          succeeded = false;
          message = "The next route has a turn. Find the star!";
          render();
        } else {
          finish(onComplete, "ai");
        }
      }
    });
  };

  const renderExam = () => {
    const exam = exams[selectedQuestion];
    content.innerHTML = `
      <h2>Final Exam · ${selectedQuestion + 1} / ${exams.length}</h2>
      <p>${exam.question}</p>
      ${examError ? `<p class="game-status" role="status">${escapeHtml(examError)}</p>` : ""}
      <div class="exam-options">
        ${shuffledAnswers.map((answer, index) => `
          <button type="button" class="${index === selectedAnswer ? "is-selected" : ""}" data-answer="${index}" aria-pressed="${index === selectedAnswer}">
            ${index + 1}. ${escapeHtml(answer.text)}
          </button>`).join("")}
      </div>
      <div class="mini-game-buttons"><button type="button" data-action="submit">Choose answer · E</button></div>
      <p class="game-status">Use the arrow keys or tap an answer.</p>
    `;
  };

  const submitExamAnswer = () => {
    if (!shuffledAnswers[selectedAnswer].correct) {
      examError = exams[selectedQuestion].hint;
      renderExam();
      return;
    }
    examError = "";
    selectedQuestion += 1;
    if (selectedQuestion < exams.length) {
      selectedAnswer = 0;
      prepareQuestion();
      renderExam();
      return;
    }
    content.innerHTML = `
      <h2>Excellent work.</h2>
      <p>One last piece of advice. Remember the logic gates project?</p>
      <p>With great power comes melted LED. ~ Uncle Ben</p>
      <p>Your portfolio is approved. Now go push it!</p>
      <div class="mini-game-buttons"><button type="button" data-action="exam-finish">See your approval</button></div>
    `;
  };

  const openExam = (onComplete) => {
    selectedAnswer = 0;
    selectedQuestion = 0;
    examError = "";
    examInputReadyAt = performance.now() + 300;
    prepareQuestion();
    renderExam();
    show("exam", onComplete);
    wireButtons((event) => {
      if (activeGame !== "exam") return;
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.answer !== undefined) {
        selectedAnswer = Number(button.dataset.answer);
        submitExamAnswer();
      } else if (button.dataset.action === "submit") {
        submitExamAnswer();
      } else if (button.dataset.action === "exam-finish") {
        finish(onComplete, "approved");
      }
    });
  };

  const onExamKey = (event) => {
    if (activeGame !== "exam") return;
    if (event.code === "KeyE" && performance.now() < examInputReadyAt) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (["ArrowUp", "ArrowLeft"].includes(event.code)) {
      selectedAnswer = (selectedAnswer + 2) % 3;
    } else if (["ArrowDown", "ArrowRight"].includes(event.code)) {
      selectedAnswer = (selectedAnswer + 1) % 3;
    } else if (["KeyE", "Space", "Enter", "KeyA"].includes(event.code)) {
      event.preventDefault();
      const finalButton = content.querySelector('[data-action="exam-finish"]');
      if (finalButton) {
        finish(activeCompletion, "approved");
      } else {
        submitExamAnswer();
      }
      event.stopImmediatePropagation();
      return;
    } else {
      return;
    }
    renderExam();
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  const openEnding = ({ duration, onReplay }) => {
    const confetti = Array.from({ length: 18 }, (_, index) => {
      const x = (index * 17 + 3) % 100;
      const delay = -(index % 7) * 0.3;
      const color = ["#f1d05d", "#8ce0d4", "#e85665", "#fff"][index % 4];
      return `<span class="confetti" style="--confetti-x:${x}%;--confetti-delay:${delay}s;--confetti-color:${color}" aria-hidden="true"></span>`;
    }).join("");
    show("ending");
    content.innerHTML = `
      <div class="ending-screen">
        ${confetti}
        <h2>PORTFOLIO APPROVED</h2>
        <p>All three project badges earned!</p>
        <div class="ending-badges" aria-label="Earned badges"><span>🔌</span><span>🤖</span><span>🎓</span></div>
        <p>Time to finish: ${escapeHtml(duration)}</p>
        <div class="mini-game-buttons">
          <button type="button" data-action="replay">Play again</button>
          <a href="about.html">About me</a>
          <a href="projects.html">My projects</a>
        </div>
      </div>
    `;
    wireButtons((event) => {
      if (activeGame !== "ending" || event.target.closest("button")?.dataset.action !== "replay") return;
      hide();
      onReplay();
    });
  };

  document.addEventListener("keydown", onExamKey, true);

  window.AdaMiniGames = Object.freeze({
    openLogic,
    openRobotics,
    openHourAI,
    openExam,
    openEnding,
    isOpen: () => !modal.hidden
  });
})();

# Connect 4 Game

This project is a fully functional Connect 4 game with a powerful AI opponent. The game can be played in two different modes: Human vs. Computer and Computer vs. Computer. The AI's strength is adjustable, and the game's appearance can be customized with various themes.

## Features

*   **Two Game Modes:** Play against an AI (Human vs. Computer) or watch two AIs battle it out (Computer vs. Computer).
*   **Adjustable AI Difficulty:** The AI's strength can be adjusted using a depth slider. A higher depth means the AI thinks further ahead, making it a more challenging opponent. The AI uses the Alpha-Beta Pruning algorithm for efficient decision-making.
*   **Multiple Themes:** The game board and pieces can be styled with several different themes (Classic, Midnight, Sunset, Ocean, Mono).
*   **Adjustable Speed:** The speed of the AI's moves and the replay speed in CVC mode can be adjusted.
*   **Score Tracking:** In Computer vs. Computer mode, the game keeps track of the number of wins for each computer and the number of ties.
*   **Interactive UI:** The game has a clean and interactive UI with clear status indicators and controls.

## How to Run

There are two ways to run this project:

### 1. Standalone HTML File

Simply open the `index.html` file in any modern web browser. The game is self-contained and will run without any additional setup.

### 2. React Application

To run the `Connect4.jsx` file as a React application, you will need to have a React project set up. If you have a project, you can use this component as part of your application. You will also need to have a CSS framework like Tailwind CSS configured in your project to ensure the styling is applied correctly.

## Technologies Used

*   **React:** The core of the application is built with React, a popular JavaScript library for building user interfaces.
*   **Tailwind CSS:** The UI is styled with Tailwind CSS, a utility-first CSS framework.
*   **Babel Standalone:** The `index.html` file uses Babel Standalone to transpile the JSX code in the browser, allowing the React component to run without a build step.

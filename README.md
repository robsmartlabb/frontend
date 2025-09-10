# Refactor React App

This project is a modern React application using Redux for state management and Tailwind CSS for styling. It is intended to be a refactor of the legacy customer.html demo UI, with all features migrated as modular, maintainable components.

## Tech Stack
- React (Create React App)
- Redux (Redux Toolkit)
- Tailwind CSS
- LocalStorage for persistent state

## Getting Started

1. Install dependencies:
   ```sh
   npm install
   ```
2. Start the development server:
   ```sh
   npm start
   ```

## Migration Plan
- Migrate each UI section (device frame, channel buttons, config modal, etc.) as a React component.
- Use Redux for all global state (config, channels, messages).
- Use Tailwind for all styling.
- Store config and messages in localStorage.

## License
MIT

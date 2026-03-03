# Overflow Tabs

A measurement-based React tabs component that automatically moves overflowing tabs into a dropdown.

Designed for real-world layouts where tabs must not wrap and layout shifts must be controlled.

## Features

- Pixel-accurate DOM measurement
- Intelligent overflow handling
- Optional swap behavior
- Active tab visibility enforcement
- Stable “More” button reservation

---

## Installation

Clone the repository:

```bash
git clone https://github.com/yasin-yilmaz/overflow-tabs.git
cd overflow-tabs
```

Install dependencies:

```bash
npm install
```

---

## Development

Run the development server:

```bash
npm run dev
```

If Storybook is included:

```bash
npm run storybook
```

---

## Build

Create a production build:

```bash
npm run build
```

Preview production build (if applicable):

```bash
npm run start
```

---

## Usage

```tsx
<OverflowTabs tabs={tabs} activeKey={activeKey} onChange={setActiveKey} />
```

---

## Tech Stack

- React
- TypeScript
- TailwindCSS
- shadcn/ui
- Radix Dropdown

---

## Author

Yasin Yılmaz
📧 [yasin.yilmaz@sistematik.net.tr](mailto:yasin.yilmaz@sistematik.net.tr)
🔗 [https://github.com/yasin-yilmaz](https://github.com/yasin-yilmaz)

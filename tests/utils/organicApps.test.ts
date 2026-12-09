import {listOrganicApps,runOrganicTool} from '../../src/services/organicApps.js';
const cases: [string,string][]=[
  [
    "word-counter",
    "Words: 2"
  ],
  [
    "text-cleaner",
    "Hello world"
  ],
  [
    "case-converter",
    "Hello World"
  ],
  [
    "bullet-maker",
    "2. Bread"
  ],
  [
    "duplicate-remover",
    "A\nB"
  ],
  [
    "line-sorter",
    "Apple\nZebra"
  ],
  [
    "email-composer",
    "Subject: Meeting"
  ],
  [
    "meeting-agenda",
    "0–15 min"
  ],
  [
    "task-planner",
    "High: Report"
  ],
  [
    "checklist",
    "- [ ] Pack charger"
  ],
  [
    "time-blocker",
    "09:00 – 09:45"
  ],
  [
    "habit-summary",
    "2/3"
  ],
  [
    "focus-plan",
    "115 min"
  ],
  [
    "date-calculator",
    "Days: 8"
  ],
  [
    "percentage",
    "180"
  ],
  [
    "monthly-budget",
    "Balance: 12500"
  ],
  [
    "bill-splitter",
    "550"
  ],
  [
    "discount",
    "Final: 1500"
  ],
  [
    "loan-emi",
    "Monthly: 10000"
  ],
  [
    "savings-goal",
    "Months: 8"
  ],
  [
    "invoice",
    "Total: 1534"
  ],
  [
    "temperature",
    "212 F"
  ],
  [
    "fuel-cost",
    "Cost: 1000"
  ],
  [
    "recipe-scaler",
    "500 g rice"
  ],
  [
    "grocery-organizer",
    "Produce\n- [ ] Apples"
  ],
  [
    "packing-planner",
    "Umbrella"
  ],
  [
    "time-offset",
    "10:00"
  ],
  [
    "flashcards",
    "A: New Delhi"
  ],
  [
    "study-planner",
    "Day 3: Math"
  ],
  [
    "grade-calculator",
    "86%"
  ],
  [
    "statistics",
    "Mean: 5"
  ],
  [
    "reading-planner",
    "30"
  ],
  [
    "json-formatter",
    "\"name\": \"ELIX\""
  ],
  [
    "query-encoder",
    "q=hello%20world"
  ],
  [
    "slug-generator",
    "my-awesome-project"
  ],
  [
    "markdown-table",
    "| --- | --- |"
  ]
];
test.each(cases)('%s executes its example',(id,expected)=>{const app=listOrganicApps().find(a=>a.id===id)!;expect(runOrganicTool(id,Object.fromEntries(app.fields.map(f=>[f.key,f.example])))).toContain(expected);});
test('36 distinct tools',()=>{const apps=listOrganicApps();expect(apps).toHaveLength(36);expect(new Set(apps.map(a=>a.tool.name)).size).toBe(36);});
test('reject invalid inputs',()=>{expect(()=>runOrganicTool('__proto__',{})).toThrow();expect(()=>runOrganicTool('word-counter',{text:'hi',extra:'x'})).toThrow();expect(()=>runOrganicTool('word-counter',{text:123})).toThrow();expect(()=>runOrganicTool('bill-splitter',{amount:'100',people:'0',tip:'0'})).toThrow();});

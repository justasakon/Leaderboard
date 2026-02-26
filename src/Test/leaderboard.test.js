/**
 * @jest-environment jsdom
 */

// DOMloading triggers document access at import time; mock it
import Leaderboard from '../modules/leaderboard.js';

jest.mock('../modules/DOMloading.js', () => {});

describe('submitScore POST method', () => {
  let leaderboard;

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';

    global.fetch = jest.fn(() => Promise.resolve({
      json: () => Promise.resolve({}),
    }));

    leaderboard = new Leaderboard('app');

    // Clear constructor GET call
    fetch.mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  /* ---------------- BASIC POST TEST ---------------- */

  test('should call fetch with correct POST parameters', async () => {
    await leaderboard.submitScore('Alice', 100);

    expect(fetch).toHaveBeenCalledTimes(1);

    expect(fetch).toHaveBeenCalledWith(
      leaderboard.apiUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Alice', score: 100 }),
      },
    );
  });

  /* ---------------- METHOD + HEADERS CHECK ---------------- */

  test('should use POST method and application/json header', async () => {
    await leaderboard.submitScore('Bob', 50);

    const fetchOptions = fetch.mock.calls[0][1];

    expect(fetchOptions.method).toBe('POST');
    expect(fetchOptions.headers['Content-Type']).toBe('application/json');
  });

  /* ---------------- BODY VALIDATION ---------------- */

  test('should send correct JSON body', async () => {
    await leaderboard.submitScore('Jane', 300);

    const fetchOptions = fetch.mock.calls[0][1];
    const body = JSON.parse(fetchOptions.body);

    expect(body).toEqual({
      name: 'Jane',
      score: 300,
    });
  });

  /* ---------------- ERROR HANDLING ---------------- */

  test('should handle fetch errors gracefully', async () => {
    console.error = jest.fn();

    fetch.mockImplementationOnce(() => Promise.reject(new Error('Network error')));

    await leaderboard.submitScore('FailUser', 10);

    expect(console.error).toHaveBeenCalledWith(
      'Error submitting score:',
      expect.any(Error),
    );
  });

  /* ---------------- FORM INTEGRATION TEST ---------------- */

  test('submitting the form should trigger POST request', async () => {
    leaderboard.nameInput.value = 'FormUser';
    leaderboard.scoreInput.value = '400';

    leaderboard.form.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );

    // wait for async handleSubmit
    await Promise.resolve();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      leaderboard.apiUrl,
      expect.objectContaining({
        method: 'POST',
      }),
    );
  });
  // success message after submit
  test('should display success message after submit', async () => {
    jest.useFakeTimers();

    leaderboard.submitScore = jest.fn(() => Promise.resolve());
    leaderboard.loadScores = jest.fn(() => Promise.resolve());

    leaderboard.nameInput.value = 'MessageUser';
    leaderboard.scoreInput.value = '150';

    await leaderboard.handleSubmit({ preventDefault: jest.fn() });

    expect(leaderboard.message.textContent)
      .toBe('✅ Score submitted successfully!');

    jest.advanceTimersByTime(3000);

    expect(leaderboard.message.textContent).toBe('');

    jest.useRealTimers();
  });
  test('form should reset after successful submit', async () => {
    leaderboard.submitScore = jest.fn(() => Promise.resolve());

    leaderboard.nameInput.value = 'ResetUser';
    leaderboard.scoreInput.value = '250';

    await leaderboard.handleSubmit({
      preventDefault: jest.fn(),
    });

    expect(leaderboard.nameInput.value).toBe('');
    expect(leaderboard.scoreInput.value).toBe('');
  });
});
/* ---------------- LOAD SCORES (GET) ---------------- */

describe('loadScores GET method and DOM rendering', () => {
  let leaderboard;

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';

    global.fetch = jest.fn();

    leaderboard = new Leaderboard('app');

    // Clear constructor initial fetch
    fetch.mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  /* ---------- 1️⃣ Should show loading state ---------- */

  test('should display loading message before fetching', async () => {
    fetch.mockImplementation(() => new Promise(() => {}), // never resolves
    );

    leaderboard.loadScores();

    expect(leaderboard.scoresContainer.innerHTML)
      .toContain('Loading...');
  });

  /* ---------- 2️⃣ Should call fetch with correct URL ---------- */

  test('should call fetch with correct API URL', async () => {
    fetch.mockResolvedValue({
      json: jest.fn().mockResolvedValue({ data: [] }),
    });

    await leaderboard.loadScores();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(leaderboard.apiUrl);
  });

  /* ---------- 3️⃣ Should render sorted scores ---------- */

  test('should sort scores in descending order before rendering', async () => {
    fetch.mockResolvedValue({
      json: jest.fn().mockResolvedValue({
        data: [
          { name: 'Low', score: 10 },
          { name: 'High', score: 100 },
          { name: 'Mid', score: 50 },
        ],
      }),
    });

    await leaderboard.loadScores();

    const listItems = leaderboard.scoresContainer.querySelectorAll('li');

    expect(listItems[0].textContent).toBe('1. High: 100');
    expect(listItems[1].textContent).toBe('2. Mid: 50');
    expect(listItems[2].textContent).toBe('3. Low: 10');
  });

  /* ---------- 4️⃣ Should render correct number of items ---------- */

  test('should render correct number of score items', async () => {
    fetch.mockResolvedValue({
      json: jest.fn().mockResolvedValue({
        data: [
          { name: 'Alice', score: 20 },
          { name: 'Bob', score: 30 },
        ],
      }),
    });

    await leaderboard.loadScores();

    const listItems = leaderboard.scoresContainer.querySelectorAll('li');

    expect(listItems.length).toBe(2);
  });

  /* ---------- 5️⃣ Should handle empty data ---------- */

  test('should render empty list if API returns no scores', async () => {
    fetch.mockResolvedValue({
      json: jest.fn().mockResolvedValue({ data: [] }),
    });

    await leaderboard.loadScores();

    expect(leaderboard.scoresContainer.children.length).toBe(0);
  });

  /* ---------- 6️⃣ Should handle API errors ---------- */

  test('should display error message if fetch fails', async () => {
    fetch.mockRejectedValue(new Error('API error'));

    await leaderboard.loadScores();

    expect(leaderboard.scoresContainer.innerHTML)
      .toContain('Error loading scores');
  });
});
describe('Sorting Logic - sortScores method', () => {
  let leaderboard;

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    leaderboard = new Leaderboard('app');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  /* ---------------- BASIC SORT TEST ---------------- */

  test('should sort scores in descending order', () => {
    const input = [
      { name: 'Low', score: 10 },
      { name: 'High', score: 100 },
      { name: 'Mid', score: 50 },
    ];

    const result = leaderboard.sortScores(input);

    expect(result).toEqual([
      { name: 'High', score: 100 },
      { name: 'Mid', score: 50 },
      { name: 'Low', score: 10 },
    ]);
  });

  /* ---------------- ALREADY SORTED ---------------- */

  test('should keep already sorted array unchanged', () => {
    const input = [
      { name: 'Top', score: 300 },
      { name: 'Second', score: 200 },
      { name: 'Third', score: 100 },
    ];

    const result = leaderboard.sortScores(input);

    expect(result).toEqual(input);
  });

  /* ---------------- SAME SCORES ---------------- */

  test('should handle equal scores correctly', () => {
    const input = [
      { name: 'A', score: 50 },
      { name: 'B', score: 50 },
      { name: 'C', score: 50 },
    ];

    const result = leaderboard.sortScores(input);

    expect(result.length).toBe(3);
    expect(result.every((item) => item.score === 50)).toBe(true);
  });

  /* ---------------- EMPTY ARRAY ---------------- */

  test('should return empty array if no scores provided', () => {
    const result = leaderboard.sortScores([]);

    expect(result).toEqual([]);
  });

  /* ---------------- NEGATIVE SCORES ---------------- */

  test('should correctly sort negative scores', () => {
    const input = [
      { name: 'NegLow', score: -100 },
      { name: 'NegHigh', score: -10 },
      { name: 'Zero', score: 0 },
    ];

    const result = leaderboard.sortScores(input);

    expect(result).toEqual([
      { name: 'Zero', score: 0 },
      { name: 'NegHigh', score: -10 },
      { name: 'NegLow', score: -100 },
    ]);
  });

  /* ---------------- IMMUTABILITY CHECK ---------------- */

  test('should not mutate original array', () => {
    const input = [
      { name: 'A', score: 10 },
      { name: 'B', score: 20 },
    ];

    const copy = [...input];

    leaderboard.sortScores(input);

    expect(input).toEqual(copy);
  });
});

describe('Event Listeners', () => {
  let leaderboard;

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';

    global.fetch = jest.fn(() => Promise.resolve({
      json: () => Promise.resolve({ data: [] }),
    }));

    leaderboard = new Leaderboard('app');

    fetch.mockClear(); // clear constructor loadScores call
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  /* ---------------- FORM SUBMIT EVENT ---------------- */

  test('should call handleSubmit when form is submitted', async () => {
    leaderboard.handleSubmit = jest.fn();

    leaderboard.attachEvents(); // reattach mocked handler

    leaderboard.form.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );

    expect(leaderboard.handleSubmit).toHaveBeenCalled();
  });

  /* ---------------- REFRESH BUTTON CLICK ---------------- */

  test('should call loadScores when refresh button is clicked', async () => {
    leaderboard.loadScores = jest.fn();

    leaderboard.attachEvents(); // reattach mocked handler

    leaderboard.refreshBtn.click();

    expect(leaderboard.loadScores).toHaveBeenCalled();
  });

  /* ---------------- INTEGRATION STYLE TEST ---------------- */

  test('clicking refresh button should trigger fetch', async () => {
    leaderboard.refreshBtn.click();

    await Promise.resolve();

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('submitting form should trigger submitScore', async () => {
    leaderboard.submitScore = jest.fn(() => Promise.resolve());

    leaderboard.nameInput.value = 'EventUser';
    leaderboard.scoreInput.value = '123';

    leaderboard.form.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );

    await Promise.resolve();

    expect(leaderboard.submitScore).toHaveBeenCalledWith('EventUser', 123);
  });
});

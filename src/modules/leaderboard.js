
import './DOMloading.js';


  class Leaderboard {
  constructor(rootId) {
    this.root = document.getElementById(rootId);
    this.apiUrl = 'https://leader-board-api-kappa.vercel.app/leaderboard';

    this.render();
    this.attachEvents();
    this.loadScores();
  }

  /* -------------------- UI RENDER -------------------- */

  render() {
    this.root.innerHTML = '';

    const title = document.createElement('h1');
    title.textContent = 'Leaderboard';

    const subtitle = document.createElement('h2');
    subtitle.textContent = 'Recent Scores';

    this.refreshBtn = document.createElement('button');
    this.refreshBtn.textContent = 'Refresh';

     const recentWrapper = document.createElement('div');
  recentWrapper.classList.add('recent-container');
  recentWrapper.append(subtitle, this.refreshBtn);

    this.scoresContainer = document.createElement('ul');
    this.scoresContainer.classList.add('score-list');
    this.scoresContainer.id = 'score-list';
    this.root.appendChild(this.scoresContainer);

   
    this.form = document.createElement('form');
     this.formTitle = document.createElement('h3');
    this.formTitle.textContent = 'Add Your Score';

    this.nameInput = document.createElement('input');
    this.nameInput.placeholder = 'Your name';
    this.nameInput.required = true;

    this.scoreInput = document.createElement('input');
    this.scoreInput.type = 'number';
    this.scoreInput.placeholder = 'Your score';
    this.scoreInput.required = true;

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.textContent = 'Submit';

    this.form.append( this.formTitle,this.nameInput, this.scoreInput, submitBtn);

    this.root.append(
      title,
      recentWrapper,
      this.scoresContainer,
      this.form
    );
    this.message = document.createElement('p');
    this.root.appendChild(this.message);
  }

  /* -------------------- EVENTS -------------------- */

  attachEvents() {
    this.form.addEventListener('submit', this.handleSubmit);
    this.refreshBtn.addEventListener('click', this.loadScores);
  }

  /* -------------------- FORM SUBMIT -------------------- */

  handleSubmit = async (e) => {
    e.preventDefault();

    const name = this.nameInput.value.trim();
    const score = Number(this.scoreInput.value);

    if (!name || isNaN(score)) return;

    await this.submitScore(name, score);

    this.form.reset();
    this.loadScores();

    this.message.textContent = "✅ Score submitted successfully!";
    setTimeout(() => {
    this.message.textContent = "";
}, 3000);
  };

  /* -------------------- API CALLS -------------------- */

  submitScore = async (name, score) => {
    try {
      await fetch(this.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, score }),
      });
    } catch (error) {
      console.error('Error submitting score:', error);
    }
  };

  loadScores = async () => {
    try {
      this.showLoading();

      const response = await fetch(this.apiUrl);
      const data = await response.json();

      const scores = data.data || [];

      const sorted = this.sortScores(scores);

      this.displayScores(sorted);
      
      
    } catch (error) {
      console.error('Error loading scores:', error);
      this.scoresContainer.innerHTML = '<li>Error loading scores</li>';
    }
  };
     sortScores = (scores) => {
  return [...scores].sort((a, b) => b.score - a.score);
};

  /* -------------------- HELPERS -------------------- */

  showLoading =() =>{
    this.scoresContainer.innerHTML = '<li>Loading...</li>';
  }
  
  displayScores =(scores) => {
    this.scoresContainer.innerHTML = '';

    scores.forEach(({ name, score }, index) => {
      const li = document.createElement('li');
      li.textContent = `${index + 1}. ${name}: ${score}`;
      this.scoresContainer.appendChild(li);
    });
  }
}
export default Leaderboard;


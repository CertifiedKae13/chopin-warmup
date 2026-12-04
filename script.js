'use strict';
/* Everything the host and narrator say. make_voice.py records these with ElevenLabs, so edit here and re-run it.
   A line is either the caption text (spoken exactly as written), or [caption, spoken] when the voice needs different wording. */

// Cutscene scripts set the mood only, so they never give away an answer.
const INTRO=[
 {id:'intro1',scene:'storm',kicker:'Tonight',title:'A storm is gathering',line:'Before we open “The Storm,” let us see what you remember.'},
 {id:'intro2',scene:'twin',kicker:'The challenge',title:'Two stories. Twenty questions.',line:'Read closely. The right answer is usually hiding in the words themselves.'},
 {id:'intro3',scene:'studio',kicker:'Live from the classroom',title:'Chopin Millionaire',line:'Lights up. Your seats are waiting.'}];
const ACTS={
 0:{id:'act1',scene:'window',kicker:'Round one',title:'The Story of an Hour',line:'An open window. A comfortable armchair. One hour.'},
 8:{id:'act2',scene:'parlor',kicker:'Round two',title:'The Kiss',line:'Drawn curtains, a low fire, and deep shadows.'},
 16:{id:'act3',scene:'twin',kicker:'Final round',title:'Side by Side',line:'Two women, two stories. What connects them?'}};
const OUTRO=[{id:'outro',scene:'storm',kicker:'Next',title:'“The Storm”',line:'Take Chopin’s ideas with you. The clouds are rolling in.'}];

// Keys are kind-number; the host picks one line of a kind at random.
const HOST_LINES={
 'think-1':'Take your time. What’s your answer?',
 'think-2':'Talk it over. What do you think?',
 'think-3':'So, what’s it going to be?',
 'final-1':'Is that your final answer?',
 'final-2':'Final answer?',
 'final-3':'Are you sure? Final answer?',
 'right-1':'That’s correct!',
 'right-2':'Yes! That’s the right answer!',
 'right-3':'Absolutely right. Well done!',
 'wrong-1':'Oh, I’m sorry. That’s not it.',
 'wrong-2':'Ooh, not this time.',
 'wrong-3':'So close, but no.',
 'rightwas-1':'The right answer was…',
 'fifty-1':'Computer, please take away two wrong answers.',
 'ask-1':['Let’s ask the class! Hold up one finger for A, two for B, three for C, or four for D.','Let’s ask the class! Hold up one finger for answer A, two for B, three for C, or four for D.'],
 'clue-1':'Here’s a clue.',
 'change-1':'Changing your mind? That’s allowed.',
 'endwin-1':'And that’s the show! Congratulations to our winners.',
 'endtie-1':'And that’s the show! A tie. Well played, everyone.',
 'endclass-1':'And that’s the show! Well played, everyone.',
 'endzero-1':'And that’s the show! Chopin wins this round, but there’s always next time.'
};
const NUMBER_WORDS=['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];

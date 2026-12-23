/* Lanternspire: what the party says. Joma is always hungry, Jasper always annoyed, Jon always cheerful,
   Luka makes up rules, Liam says one or two words, and Lukrecia lets things slip.
   Floors 11 to 100 are in words2.js. Lines are not repeated until the others for the same moment have been used. */
(function (root) {
  const J = { m: 'warden', p: 'archer', n: 'lamp', k: 'bell', l: 'dancer', c: 'mender', w: 'wick', r: 'rips', b: 'barley', v: 'silvie', q: 'quill', a: 'mama', o: 'papa', N: 'night' };
  // "p: text / k: text" becomes [[hero, text], ...]
  const talk = (s) => s.split(' / ').map((q) => [J[q[0]], q.replace(/^\w+: /, '')]);
  // by reason, then by hero. A hero without a line of their own uses '*'
  const L = {
    stairs: { archer: ['There. The way up. Can we go?', 'Found it. Nobody touch anything.', 'That’s the way up. Finally.'], '*': ['There’s the way up!'] },
    'stairs-done': { archer: ['Seen it all. Up we go.', 'Nothing left. Up. Now.'], '*': ['All done here!'] },
    stay: { bell: ['New rule: we stay until it’s ALL done.', 'We’re staying! I decided. You decided. We decided.', 'Nobody leaves until the map is finished!'], '*': ['We’re staying, then.'] },
    key: { bell: ['A key! Keys open things. That’s a rule.', 'I saw the key first!'], '*': ['There’s the key.'] },
    'got-key': { bell: ['I’m holding the key. I’m the key boss now.', 'Key! Now find the gate!'], dancer: ['Mine!'], warden: ['Got the key. Is it a biscuit? No.'], archer: ['Key. Good. Gate next.'], '*': ['Got the key.'] },
    door: { warden: ['Key goes in the gate. Easy.', 'To the gate. Then lunch.'], '*': ['To the gate.'] },
    chest: { dancer: ['Mine!', 'Box!', 'Open!'], warden: ['A chest. Please be a sandwich.'], '*': ['A chest!'] },
    explore: { bell: ['What’s over there? We’re looking.', 'I’ll draw a map. In my head.', 'New rule: we check everything.', 'This way! I’m guessing!'], archer: ['Fine. This way.'], lamp: ['Ooh, what’s round here!'], '*': ['This way.'] },
    hunt: { warden: ['There’s one left over there. Come on.', 'I can hear one snoring.'], '*': ['One more over there.'] },
    boss: { warden: ['That’s a big one. Behind me.', 'Big one. All the more dinner.'], '*': ['That’s a big one.'] },
    opened: { warden: ['No cheese.', 'Not food. Shame.', 'It’s a sword. I’m sorry for my loss.'], bell: ['Treasure! We share. That’s a rule.'], dancer: ['Mine!', 'Ooh!', 'Mine share.'], lamp: ['Shiny!'], archer: ['Anything good? No? Moving on.'], '*': ['Treasure!'] },
    rich: { lamp: ['Look at that! Look at it!'], bell: ['Best treasure ever. Until the next one.'], archer: ['...That’s actually good.'], '*': ['That’s a good one!'] },
    mimic: { archer: ['The chest bit me. Of course it did.'], warden: ['The box has teeth! Rude.'], dancer: ['No!'], bell: ['Chests aren’t allowed to bite!'], '*': ['That chest bites!'] },
    bread: { warden: ['Bread!', 'Mm. Anyone else? No? More for me.'], archer: ['Bread. Fine.'], dancer: ['Bread!'], bell: ['Crust first. That’s how you do it.'], lamp: ['Crunchy!'], mender: ['Bread. It is... square?'], '*': ['Bread.'] },
    tea: { dancer: ['Again!'], archer: ['I’m up. I’m annoyed, but I’m up.'], warden: ['Tea. Got any biscuits?'], bell: ['I wasn’t sleeping. I was planning.'], lamp: ['Good as new!'], mender: ['Ah. That is better.'], '*': ['Back up!'] },
    rest: { mender: ['Sit for a moment. I will mend you.', 'There. You were only slightly unravelled.', 'In my day we simply... never mind. Drink some water.'], '*': ['A short rest.'] },
    revive: { mender: ['Up you get.', 'Not yet, dear. Up.'], '*': ['Up you get.'] },
    down: { warden: ['Need. A sit.', 'I’ll just be here. If anybody passes a kitchen.'], archer: ['Finally. A rest.', 'I’m sitting down. Don’t look at me.'], lamp: ['I’m fine! The floor’s lovely!', 'Whew! Little sit!'], bell: ['I’m being a boss from down here.', 'I’m not tired. I’m sitting. On purpose.'], dancer: ['Nap.'], mender: ['I will sit a moment.'] },
    fight: {
      warden: ['Behind me!', 'Mine’s the one on the left. And the others.', 'Monsters. Then lunch.'],
      archer: ['Why do they always see us first.', 'Great. Company.', 'Nobody name them.'],
      lamp: ['Hello, everybody!', 'New friends! Oh. Not friends!'],
      bell: ['Monsters! Can I ring it? I’m ringing it.', 'Rule four! Nobody bites!'],
      dancer: ['Bonk!', 'Mine!'],
      mender: ['Oh dear. Visitors.'],
      '*': ['Monsters!'],
    },
    trap: { archer: ['Spikes. There. Walk round.', 'Trap. Step where I step.'], '*': ['A trap. Go round it.'] },
    lantern: { warden: ['I’ve got the lantern.'], mender: ['I will carry the light. I am used to it.'], bell: ['I’m the lantern boss now!'], lamp: ['I’ll hold the light!'], archer: ['Give me that.'], dancer: ['Mine!'] },
    'move-on': { archer: ['Can’t reach them. Moving on.'], '*': ['Can’t reach them. Keep going.'] },
  };
  // teamwork, the first time it happens on a floor
  const MIX = {
    'Frozen!': ['c: Frozen solid. How tidy.', 'n: Splash, then freeze! We’re a recipe!'],
    'Shatter!': ['m: Frozen AND flat. Lovely.', 'k: It went everywhere! Do it again!'],
    'Melted!': ['n: Oops! It was frozen and I toasted it!', 'p: I JUST froze that one.'],
    'Steam!': ['n: Steam! It’s like a bath!', 'p: Now I can’t see AND I’m damp.'],
    'Dazzled!': ['k: They can’t see! Hit them while they can’t see!', 'l: Peekaboo!'],
  };
  // little conversations on the way. Anywhere first, then the ones that belong to one floor
  const IDLE = [
    'n: New floor! New friends! / p: New floor. Same idiots.',
    'k: I made a plan! / p: It’s a drawing of a horse. / k: The horse is the plan.',
    'm: I spy something beginning with S. / p: Sandwich. / m: ...How do you always get it?',
    'k: Are we there yet? / p: No. / l: Yet?',
    'k: Would you fight one big moth or a hundred small moths? / p: Neither. / k: You have to pick. / p: ...How big?',
    'm: If you could have any food right now... / p: No.',
    'k: Jasper, what’s your favourite colour? / p: I don’t have one. ...Green. The dark kind.',
    'n: Isn’t this nice, all of us together? / p: I was happy before I met you. / n: You remember when we met!',
    'm: That way smells like onions. / p: We are not choosing by smell.',
    'm: I remember that rock. / p: It’s a rock. / m: I named it Dennis.',
    'p: We’ve been here before. / c: Which time?',
    'k: Liam, what did we say about running off? / l: No. / k: That’s right. We said no.',
    'm: Where’s Liam? / p: On your shoulders. Eating your bread.',
    'm: That feels warm. Like soup. / c: I believe that is the kindest thing you know how to say.',
    'k: Why don’t you have a shadow? / c: I left it at home.',
    'm: What’s your favourite food? / c: Bread. It is... square? / m: I’m so worried about you.',
    'p: How old is this place? / c: Four hundred and... I would not know. I am thirty.',
    'p: Complaint fourteen. My boots. / n: Jasper’s keeping a list! / p: Complaint fifteen.',
    'm: That was a two-snack walk. / l: Snack?',
    'k: When I’m big I’ll live in a tower. With a slide. / l: Slide!',
    'k: My bell is the loudest in the world. I checked. / p: We know.',
    'm: Joke for you. What’s round and brown? / p: You, after lunch.',
    'n: I’m going to call the next one Humphrey. / p: Don’t name them.',
    'l: Up! / p: I am not carrying you. / l: Up. / p: ...Fine.',
  ].map(talk);
  const HERE = {
    1: ['p: We’re indoors. / n: It’s a lovely indoors!', 'p: Is that sun square? / n: It’s doing its best!', 'm: Is any of this grass food? / p: You’re not a cow.'],
    2: ['m: Glowing fruit. Can I... / p: They’re lanterns. / m: Can I, though?', 'l: Moth! / p: Many moths. / l: MANY moth!'],
    3: ['k: Nobody’s home. / m: Nobody’s cooking. That’s worse.', 'p: That door is painted on. So is that one. Who builds this?', 'k: That washing line is all left socks!'],
    4: ['m: Lily pad. Big enough for a picnic. / p: No.', 'n: Look at all the stars! / p: There’s a gap. Someone forgot some.', 'l: Splash! / p: Don’t you dare.'],
    5: ['m: These hills are hats. / p: These hills are hats.', 'k: Lost Property! Maybe my other glove is here! / l: Glove?', 'm: A handsome bucket! / p: It’s a helmet. No. It’s a bucket.'],
    6: ['m: These mushrooms are either delicious or... / p: Or what? / m: ...Never mind.', 'p: I can’t see my own feet. / n: It’s cosy!', 'l: Hi. / p: WHO SAID THAT.'],
    7: ['p: That sheep is bigger than the windmill. / n: Good for the sheep!', 'm: Windmill means flour. Flour means bread. / l: Bread!'],
    8: ['m: It’s honey. The whole canyon is honey. / p: Please don’t lick the canyon.', 'k: My shoe is stuck. My other shoe is stuck. / l: Shoe!'],
    9: ['p: Don’t look down. / k: I looked down. / p: I said don’t. / k: It’s very down.', 'n: Does anybody else hear humming? / p: No. And if you start, I’m leaving.'],
    10: ['p: A door with no house. Naturally.', 'k: Is that his hill? / c: He has stood there a long time.'],
  };
  for (const k in HERE) HERE[k] = HERE[k].map(talk);
  // the one story spot on each floor
  const STORY = {
    1: 'k: Halt! This is MY meadow now. / p: It isn’t. / k: Did you name it? I named it.',
    2: 'k: Somebody hung all these up. One each. / c: So nobody would be afraid of the dark.',
    3: 'l: Bye. / p: ...Did that big one just run away from Liam? / k: It’s the spoon.',
    4: 'k: Why is there an empty bit in the sky? / c: Is there? I never noticed.',
    5: 'k: That’s Papa’s hat! They’re not far! / n: Then we’re going the right way! / p: ...There are a lot of coats here.',
    6: 'k: I count twelve arrows. / p: Eleven. / k: Twelve. / p: Then you count wrong.',
    7: 'm: Lukrecia, you’re floating. / c: It is a posture thing.',
    8: 'k: Someone wrote here! “Floor 8. My feet hurt. It is still following me. Good.” / n: Who writes “good” after that?',
    9: 'n: Listen. It’s the same little tune. / p: It’s the wind. / n: It’s a nice wind!',
    10: 'p: Oh good. The one who wants our lantern. / m: Did he just say please?',
  };
  // what they talk about in camp, before each floor
  const CAMP = {
    2: 'k: Rule one. Nobody gets lost. Rule two. I’m in charge. / p: Who decided that? / k: Rule two did.',
    3: 'k: That’s one supper they missed. It’s fine. Mama says “five minutes” and it’s an hour. / m: I saved them a bowl.',
    4: 'p: How did the old man get here before us? / m: Has he got sandwiches? / p: That is not the question.',
    5: 'k: Two bowls tonight. In case they’re both hungry. / m: Already done.',
    6: 'p: Who put a frog in my boot? / l: Frog! / p: That wasn’t a question.',
    7: 'n: Jasper, that was a beautiful shot today! / p: I was aiming at the other one.',
    8: 'm: A sheep looked at me. / p: And? / m: It knew things.',
    9: 'k: Somebody climbed up here before us. Their feet hurt. / m: Then they’ll want supper too.',
    10: 'n: Nearly at ten! / p: I don’t like the quiet. / c: No. Neither does he.',
  };
  // after the Snuffer
  const END = [
    ['wick', 'Seven nights I tried to stop you. Seven! Do you think I like moths?'],
    ['lamp', 'You wanted to steal our light.'],
    ['wick', 'I wanted to put it OUT. I have kept that door shut for a hundred years, and you three made soup on it.'],
    ['warden', 'It was good soup.'],
    ['archer', 'People got past you, though. We saw the coats.'],
    ['wick', 'I have to sleep sometimes. Two of them came by with a cart full of lamps. They were so polite. I can’t hit polite people.'],
    ['bell', 'That’s Mama and Papa!'],
    ['archer', 'What’s behind the door?'],
    ['wick', 'My sister. And the thing she went up there to hold.'],
  ];
  // no repeats until everything for that moment has been said
  const used = {};
  function pick(id, a, R = Math.random) {
    let u = used[id];
    if (!u || u.length >= a.length) used[id] = u = u && a.length > 1 ? [u[u.length - 1]] : [];
    const left = a.map((_, i) => i).filter((i) => !u.includes(i)),
      i = left.length ? left[Math.floor(R() * left.length)] : 0;
    u.push(i);
    return a[i];
  }
  function line(why, job) {
    const g = L[why],
      a = g && (g[job] || g['*']);
    return a ? pick(why + (g[job] ? job : '*'), a) : null;
  }
  const mix = (k) => MIX[k] && talk(pick('mix' + k, MIX[k]))[0];
  // only conversations where everybody in them is still standing. Floor lines come first
  function idle(f, jobs) {
    const ok = (l) => l.every(([j]) => jobs.includes(j)),
      here = (HERE[f] || []).filter(ok),
      any = IDLE.filter(ok);
    const h = here.length && (used['h' + f] || []).length < here.length;
    if (h && Math.random() < 0.6) return pick('h' + f, here);
    return any.length ? pick('idle', any) : null;
  }
  root.Words = { talk, L, IDLE, HERE, STORY, CAMP, END, line, mix, idle, story: (f) => (STORY[f] ? talk(STORY[f]) : []), camp: (f) => (CAMP[f] ? talk(CAMP[f]) : []) };
})(typeof window !== 'undefined' ? window : globalThis);

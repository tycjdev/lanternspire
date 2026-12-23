/* Lanternspire: what the heroes say. Joma is always hungry, Jasper always annoyed, Jon always cheerful,
   Luka is seven and makes up rules, Liam says one or two words, and Lukrecia lets things slip. */
(function (root) {
  // by reason, then by hero. Any hero without a line of their own falls back to '*'
  const L = {
    stairs: {
      archer: ['Stairs. Finally.', 'There. Stairs. Can we go?', 'Stairs. Nobody touch anything.'],
      bell: ['Stairs! I saw them first. That counts.', 'Last one up is a turnip!'],
      dancer: ['Up!', 'Stairs!'],
      '*': ['Stairs. Straight up.'],
    },
    'stairs-oil': {
      lamp: ['Oil’s getting low! Stairs, friends!', 'Half a lantern left. Let’s go up while we can still see!', 'Ooh, the wick’s shrinking. Stairs!'],
      warden: ['Light’s going. Stairs. Then dinner.'],
      '*': ['The oil is low. Stairs.'],
    },
    'stairs-safe': {
      mender: ['That is enough for one floor. The stairs.', 'We have pushed our luck. Up we go.', 'Let us not be brave today. Stairs.'],
      '*': ['Safe is good. Stairs.'],
    },
    'stairs-skip': {
      mender: ['Leave that chest. The stairs matter more.', 'Not that chest. Not today.'],
      archer: ['Ignore the chest. I said ignore it.'],
      '*': ['Leave the chest.'],
    },
    'stairs-done': {
      archer: ['Seen it all. Stairs.', 'That’s every room. Stairs. Now.'],
      bell: ['We found EVERYTHING. Stairs time!'],
      '*': ['All done here. Stairs.'],
    },
    key: {
      bell: ['A key! Keys open doors. That’s a rule.', 'I bet that key opens the stairs door. I bet a hundred.'],
      dancer: ['Key! Mine!'],
      '*': ['There’s the key.'],
    },
    'got-key': {
      bell: ['I’m holding the key. I’m the key boss now.'],
      dancer: ['Mine!'],
      warden: ['Got the key. Is it a biscuit? No.'],
      archer: ['Key. Good. Door next.'],
      '*': ['Got the key.'],
    },
    door: {
      warden: ['Key goes in the door. Easy.', 'Door’s open. Smells like stairs.'],
      '*': ['The door is open.'],
    },
    chest: {
      dancer: ['Mine!', 'Box!', 'Open!'],
      bell: ['A chest! Can I open it? I’m good at opening.'],
      warden: ['A chest. Maybe there’s cheese in it.'],
      '*': ['A chest.'],
    },
    'chest-loot': {
      bell: ['Treasure first. I made that rule.', 'Chest! The plan says chests!'],
      dancer: ['Mine!'],
      '*': ['Treasure first.'],
    },
    explore: {
      bell: ['What’s in there? Can we look? We’re looking.', 'I’ll draw a map. In my head.', 'New rule: we check every room.'],
      lamp: ['Ooh, a new hallway!', 'Let’s see what’s round here!'],
      archer: ['Fine. This way.', 'Another hallway. Great.'],
      dancer: ['Go!'],
      mender: ['This way, I think. It used to be this way.'],
      '*': ['This way.'],
    },
    opened: {
      warden: ['No cheese.', 'Not food. Shame.'],
      bell: ['I’m keeping it in the bag. Bags are for keeping.'],
      dancer: ['Mine!', 'Ooh!'],
      lamp: ['Shiny!'],
      '*': ['Into the bag.'],
    },
    rich: {
      lamp: ['Look at that! Look at it!', 'That’s a good one!'],
      bell: ['That’s the best treasure ever. Until the next one.'],
      '*': ['That’s a good one.'],
    },
    full: {
      archer: ['No room. Leaving it.', 'The bag’s full. Of course it is.'],
      warden: ['Bag’s full. Full of bread, at least.'],
      '*': ['No room in the bag.'],
    },
    mimic: {
      archer: ['The chest bit me. Of course it did.'],
      warden: ['The box has teeth!'],
      dancer: ['No!'],
      bell: ['Chests aren’t allowed to bite! That’s a rule!'],
      '*': ['That chest bites!'],
    },
    flask: {
      warden: ['More oil. Smells like chips.'],
      lamp: ['Topping up the lantern!'],
      '*': ['Fresh oil.'],
    },
    dark: {
      archer: ['Great. Now it’s dark.', 'Who forgot the oil? Don’t answer.'],
      lamp: ['It’s dark, but that’s okay! We have each other!'],
      warden: ['Lantern’s out. I can’t see my lunch.'],
      '*': ['The lantern is out.'],
    },
    bread: {
      warden: ['Bread!', 'Mm. Bread. Anyone else? No? More for me.'],
      archer: ['Bread. Fine.'],
      dancer: ['Bread!'],
      bell: ['I’m eating the crust first. That’s how you do it.'],
      lamp: ['Crunchy!'],
      mender: ['Thank you. Bread was a good idea, back then.'],
      '*': ['Bread.'],
    },
    tea: {
      dancer: ['Again!'],
      archer: ['I’m up. I’m annoyed, but I’m up.'],
      warden: ['Tea. Got any biscuits?'],
      bell: ['I wasn’t sleeping. I was planning.'],
      lamp: ['Good as new!'],
      mender: ['Ah. That is better.'],
      '*': ['Back on my feet.'],
    },
    rest: {
      mender: ['Sit for a moment. I will mend you.', 'Rest. The stairs will wait. They always have.'],
      '*': ['A short rest.'],
    },
    revive: {
      mender: ['Up you get.', 'Not yet. Up.'],
      '*': ['Up you get.'],
    },
    down: {
      warden: ['Need. A sit.', 'Just resting my eyes. And my legs.'],
      archer: ['I’m sitting down. Don’t look at me.'],
      lamp: ['Whew! Little sit!'],
      bell: ['I’m not tired. I’m just sitting. On purpose.'],
      dancer: ['Nap.'],
      mender: ['I will sit a moment.'],
    },
    fight: {
      warden: ['Behind me!', 'Monsters. Then lunch.', 'Stand behind the big one. That’s me.'],
      bell: ['Monsters! Can I ring it? I’m ringing it.'],
      '*': ['Monsters!'],
    },
    trap: {
      archer: ['Spikes there. Walk round.', 'Trap. Step where I step.'],
      '*': ['A trap. Go round it.'],
    },
    lantern: {
      warden: ['I’ve got the lantern.'],
      mender: ['I will carry the light. I am used to it.'],
      bell: ['I’m the lantern boss now!'],
      lamp: ['I’ll hold the light!'],
      archer: ['Give me that. I’ll carry it.'],
      dancer: ['Mine!'],
    },
    'move-on': {
      archer: ['Can’t reach them. Moving on.'],
      '*': ['We can’t reach them. Keep going.'],
    },
  };
  // little things said while walking, so the party feels like people
  const IDLE = {
    warden: ['Is there a kitchen on this floor?', 'I smell soup. Old soup. Still counts.', 'When we get to the top, is there food?', 'I packed bread. I ate the bread.'],
    archer: ['Why is it always stairs.', 'If anyone touches me with that spoon again.', 'This tower is badly built.', 'Who even lives here.'],
    lamp: ['Isn’t this nice? All of us, together!', 'I love a good tower!', 'Look how high we are already!', 'What a lovely spooky hallway!'],
    bell: [
      'How tall is the tower? Is it a hundred? Is it a million?',
      'When I’m big I’m going to live in a tower. With a slide.',
      'New rule: whoever sees a monster first gets a point.',
      'Why do monsters live in towers? Is it the view?',
      'My bell is the loudest bell in the world. I checked.',
      'I’m calling this one the Wobbly Corridor.',
    ],
    dancer: ['Spoon!', 'Up!', 'Again!', 'Mine!', 'No!', 'Big stairs!'],
    mender: [
      'I remember when this tower was only three floors.',
      'The stones were warmer, once.',
      'Mind the seventh step. It always creaks.',
      'Someone has moved the rooms around. How rude.',
      'Ah, this hall. It has not changed much.',
      'I remember when this mountain was small.',
    ],
  };
  // Luka names the rooms. He is very sure about it
  const ROOMNAME = ['I’m calling this {n}.', 'This is {n}. I just decided.', 'Welcome to {n}! I named it.'];
  const pick = (a, r) => a[Math.floor((r === undefined ? Math.random() : r) * a.length) % a.length];
  function line(why, job, r) {
    const g = L[why];
    if (!g) return null;
    const a = g[job] || g['*'];
    return a ? pick(a, r) : null;
  }
  root.Words = { L, IDLE, ROOMNAME, line, pick };
})(typeof window !== 'undefined' ? window : globalThis);

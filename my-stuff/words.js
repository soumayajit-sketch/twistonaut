// The words on the Word Cube. Add your own to any list!
//
// Three rules keep every box easy to read:
//
//   - Words that are spelled letter by letter have exactly 3 letters.
//   - Sentences have exactly 3 words, because a row has 3 boxes.
//   - One word on one box has 7 letters at most.
//
// The lists longWords and longSentences are for the 4x4. There a row has 4
// boxes, so it is 4 letters and 4 words. The boxes are smaller, so one word has
// 6 letters at most.
//
// easy, medium and hard belong to "Easier practice", "Play" and "Harder
// challenge". `meaning` is the first hint that Zib gives, so it should not
// say the word itself.

/** Level 1, Letter Row: spell one word. */
export const letterWords = {
  easy: [
    { word: 'sun', meaning: 'It is the star that warms our planet.' },
    { word: 'cat', meaning: 'It purrs, and it always lands on its feet.' },
    { word: 'dog', meaning: 'It wags its tail when you come home.' },
    { word: 'bed', meaning: 'You sleep in it.' },
    { word: 'cup', meaning: 'You drink hot chocolate from it.' },
    { word: 'hat', meaning: 'You wear it on your head.' },
    { word: 'bus', meaning: 'It takes many people to school at once.' },
    { word: 'cow', meaning: 'It eats grass and gives milk.' },
    { word: 'pen', meaning: 'You write with it, and it has ink inside.' },
    { word: 'box', meaning: 'You can put things in it and close the lid.' },
  ],
  medium: [
    { word: 'sky', meaning: 'It is blue by day and full of stars at night.' },
    { word: 'owl', meaning: 'This bird hunts at night and says "hoo".' },
    { word: 'fox', meaning: 'It has red fur and a bushy tail.' },
    { word: 'key', meaning: 'It opens a lock.' },
    { word: 'map', meaning: 'It shows you the way.' },
    { word: 'sea', meaning: 'It is salty, and whales live in it.' },
    { word: 'jam', meaning: 'It is made of fruit, and you spread it on bread.' },
    { word: 'zoo', meaning: 'You can visit lions and penguins there.' },
    { word: 'ice', meaning: 'Water turns into this when it is very cold.' },
    { word: 'nut', meaning: 'A squirrel hides it for the winter.' },
  ],
  hard: [
    { word: 'gem', meaning: 'It is a stone that sparkles, such as a ruby.' },
    { word: 'fog', meaning: 'It is a cloud that sits on the ground.' },
    { word: 'elf', meaning: 'It is a small magic person in stories.' },
    { word: 'jet', meaning: 'It is a very fast plane.' },
    { word: 'oak', meaning: 'It is a strong tree that grows acorns.' },
    { word: 'yak', meaning: 'It is a very hairy animal from cold mountains.' },
    { word: 'dew', meaning: 'These tiny drops sit on the grass in the morning.' },
    { word: 'emu', meaning: 'It is a tall bird that cannot fly.' },
    { word: 'wax', meaning: 'Candles are made of it.' },
    { word: 'ivy', meaning: 'It is a green plant that climbs up walls.' },
  ],
};

/**
 * Level 2, Word Hunt. Put [square brackets] around the words to spell. There
 * is one meaning for each of them, in the same order.
 */
export const wordHunts = {
  easy: [
    { sentence: 'The [sun] is [hot].', meanings: ['It is the star that warms our planet.', 'It is the opposite of cold.'] },
    { sentence: 'My [cat] is [big].', meanings: ['It purrs, and it always lands on its feet.', 'It is the opposite of small.'] },
    { sentence: 'The [dog] can [run].', meanings: ['It wags its tail when you come home.', 'It means to go fast on your feet.'] },
    { sentence: 'Put the [hat] on the [bed].', meanings: ['You wear it on your head.', 'You sleep in it.'] },
    { sentence: 'The [bus] is [red].', meanings: ['It takes many people to school at once.', 'It is the colour of a ripe tomato.'] },
    { sentence: 'The [pig] is in the [mud].', meanings: ['This farm animal says "oink".', 'It is wet, brown earth.'] },
  ],
  medium: [
    { sentence: 'The [cat] [sat] on the [mat].', meanings: ['It purrs, and it always lands on its feet.', 'It did this yesterday, and today it sits.', 'You wipe your shoes on it at the door.'] },
    { sentence: 'The [owl] can [see] the [sky].', meanings: ['This bird hunts at night and says "hoo".', 'You do this with your eyes.', 'It is blue by day and full of stars at night.'] },
    { sentence: 'We [ate] [hot] [pie].', meanings: ['We did this yesterday, and today we eat.', 'It is the opposite of cold.', 'It is a round pastry with apples inside.'] },
    { sentence: 'A [fox] [ran] to its [den].', meanings: ['It has red fur and a bushy tail.', 'It did this yesterday, and today it runs.', 'It is the home of a wild animal.'] },
    { sentence: 'The [ant] [dug] a [pit].', meanings: ['It is a tiny insect that can lift a big leaf.', 'It did this yesterday, and today it digs.', 'It is a hole in the ground.'] },
    { sentence: 'I [put] [jam] on my [bun].', meanings: ['It means to place something somewhere.', 'It is made of fruit, and it is sweet.', 'It is a small, round, soft bread.'] },
  ],
  hard: [
    { sentence: 'The [shy] [elf] [hid] in the [fog].', meanings: ['It is how you feel when you do not dare to say hello.', 'It is a small magic person in stories.', 'It did this so that nobody could see it.', 'It is a cloud that sits on the ground.'] },
    { sentence: 'A [wet] [dog] [ran] to the [van].', meanings: ['It is the opposite of dry.', 'It wags its tail when you come home.', 'It did this yesterday, and today it runs.', 'It is bigger than a car and smaller than a truck.'] },
    { sentence: 'The [sly] [fox] [lay] by the [oak].', meanings: ['It means clever and full of tricks.', 'It has red fur and a bushy tail.', 'It did this yesterday, and today it lies down.', 'It is a strong tree that grows acorns.'] },
    { sentence: 'The [red] [jet] [lit] up the [sky].', meanings: ['It is the colour of a ripe tomato.', 'It is a very fast plane.', 'It made the dark bright.', 'It is blue by day and full of stars at night.'] },
    { sentence: 'The [old] [cow] [ate] the [hay].', meanings: ['It is the opposite of young.', 'It gives milk.', 'It did this yesterday, and today it eats.', 'It is dry grass for farm animals.'] },
  ],
};

/** Level 3, Sentence Row: every box carries a whole word. */
export const sentences = {
  easy: [
    { sentence: 'I love space.', meaning: 'It tells how you feel about the stars and planets.' },
    { sentence: 'Cats drink milk.', meaning: 'It tells what goes into a kitty\'s bowl.' },
    { sentence: 'Dogs like walks.', meaning: 'It tells why somebody waits at the door with a lead.' },
    { sentence: 'We see stars.', meaning: 'It tells what is above us on a clear night.' },
    { sentence: 'Birds can fly.', meaning: 'It tells what wings are for.' },
    { sentence: 'Bees make honey.', meaning: 'It tells where something sweet and golden comes from.' },
    { sentence: 'Fish can swim.', meaning: 'It tells how somebody with fins gets around.' },
    { sentence: 'I read books.', meaning: 'It tells what you do with a good story.' },
    { sentence: 'Frogs love rain.', meaning: 'It tells who is happy when it pours.' },
    { sentence: 'The sun shines.', meaning: 'It tells about good weather.' },
  ],
  medium: [
    { sentence: 'My robot dances.', meaning: 'It tells about a machine that likes music.' },
    { sentence: 'The moon glows.', meaning: 'It tells about a round light at night.' },
    { sentence: 'Rockets fly high.', meaning: 'It tells how astronauts leave the ground.' },
    { sentence: 'Whales sing songs.', meaning: 'It tells about music deep in the sea.' },
    { sentence: 'She paints planets.', meaning: 'It tells about an artist who loves space.' },
    { sentence: 'Zebras have stripes.', meaning: 'It tells about black and white animals.' },
    { sentence: 'He tells jokes.', meaning: 'It tells about somebody who makes you laugh.' },
    { sentence: 'Snails move slowly.', meaning: 'It tells about animals who are never in a hurry.' },
    { sentence: 'Kittens chase string.', meaning: 'It tells about a game that young cats play.' },
    { sentence: 'We built castles.', meaning: 'It tells about a day with sand and buckets.' },
  ],
  hard: [
    { sentence: 'Comets have tails.', meaning: 'It tells about balls of ice that fly past the sun.' },
    { sentence: 'Foxes hunt quietly.', meaning: 'It tells how a red animal finds its dinner.' },
    { sentence: 'Planets orbit stars.', meaning: 'It tells how worlds go round and round.' },
    { sentence: 'Spiders weave webs.', meaning: 'It tells who makes the sparkling nets in the garden.' },
    { sentence: 'Wolves howl loudly.', meaning: 'It tells about a sound in the forest at night.' },
    { sentence: 'Nobody likes waiting.', meaning: 'It tells how people feel in a long line.' },
    { sentence: 'Rivers carve valleys.', meaning: 'It tells what water does to rock in a million years.' },
    { sentence: 'Magnets attract iron.', meaning: 'It tells why some things stick to the fridge.' },
    { sentence: 'Brave knights listen.', meaning: 'It tells what a good hero does before a fight.' },
    { sentence: 'Clouds hide planes.', meaning: 'It tells why you can hear something and not see it.' },
  ],
};

/** Level 4, Story Cube: 2 sentences in easy, 3 in medium and 4 in hard. */
export const stories = {
  easy: [
    { sentences: ['The cat sleeps.', 'It dreams happily.'], meaning: 'Somebody with whiskers takes a very good nap.' },
    { sentences: ['My dog barks.', 'He wants lunch.'], meaning: 'Somebody is loud because of an empty bowl.' },
    { sentences: ['We planted seeds.', 'Tall flowers grew.'], meaning: 'A garden begins small and ends big.' },
    { sentences: ['The robot woke.', 'It waved hello.'], meaning: 'A machine opens its eyes and is friendly.' },
  ],
  medium: [
    { sentences: ['A rocket landed.', 'The door opened.', 'Aliens said hello.'], meaning: 'Visitors come from far away, and they are polite.' },
    { sentences: ['Rain fell hard.', 'We stayed inside.', 'Grandma made soup.'], meaning: 'A grey day turns warm and cosy.' },
    { sentences: ['Leo found eggs.', 'Dragons hatched quickly.', 'Leo hugged them.'], meaning: 'A boy gets some very unusual pets.' },
    { sentences: ['The wind blew.', 'My hat flew.', 'Crows wore it.'], meaning: 'Some birds become very fashionable.' },
  ],
  hard: [
    { sentences: ['Night fell softly.', 'The owl woke.', 'Mice ran home.', 'Nobody got caught.'], meaning: 'A hunter wakes up, and everyone stays safe.' },
    { sentences: ['Ava built rockets.', 'One flew away.', 'She chased it.', 'They reached Mars.'], meaning: 'A girl follows her own invention to another planet.' },
    { sentences: ['Our boat rocked.', 'Waves grew taller.', 'The captain smiled.', 'Land was close.'], meaning: 'A stormy trip at sea ends well.' },
    { sentences: ['Zib baked cakes.', 'They were purple.', 'We tasted them.', 'Our tongues glowed.'], meaning: 'A robot cooks, and something funny happens.' },
  ],
};

/** Level 6, Big Letter Row, on the 4x4: words with 4 letters. */
export const longWords = {
  easy: [
    { word: 'moon', meaning: 'It is the round light in the night sky.' },
    { word: 'fish', meaning: 'It has fins and lives in water.' },
    { word: 'tree', meaning: 'Birds build nests in it, and it has a trunk.' },
    { word: 'book', meaning: 'It has pages, and there is a story inside.' },
    { word: 'duck', meaning: 'This bird says "quack" and likes ponds.' },
    { word: 'frog', meaning: 'It is green, and it can jump very far.' },
    { word: 'milk', meaning: 'It is a white drink that comes from cows.' },
    { word: 'door', meaning: 'You open it to go into a room.' },
    { word: 'bell', meaning: 'It goes "ding dong".' },
    { word: 'cake', meaning: 'It is sweet, and it has candles on your birthday.' },
  ],
  medium: [
    { word: 'wolf', meaning: 'It looks like a big grey dog, and it howls.' },
    { word: 'lamp', meaning: 'It helps you to read in the evening.' },
    { word: 'kite', meaning: 'It flies in the wind, and you hold the string.' },
    { word: 'nest', meaning: 'A bird lays its eggs here.' },
    { word: 'snow', meaning: 'It is cold and white, and you can build a man with it.' },
    { word: 'crab', meaning: 'It walks sideways on the beach.' },
    { word: 'drum', meaning: 'You make music by hitting it with two sticks.' },
    { word: 'leaf', meaning: 'It is green in summer, and it falls down in autumn.' },
    { word: 'ship', meaning: 'It carries people and boxes across the sea.' },
    { word: 'rain', meaning: 'It falls from the clouds and makes puddles.' },
  ],
  hard: [
    { word: 'lynx', meaning: 'It is a wild cat with tufts on its ears.' },
    { word: 'yolk', meaning: 'It is the yellow part of an egg.' },
    { word: 'moth', meaning: 'It looks like a butterfly, and it loves lamps.' },
    { word: 'knot', meaning: 'You tie one in your shoelaces.' },
    { word: 'harp', meaning: 'It is a tall instrument with many strings.' },
    { word: 'myth', meaning: 'It is a very old story about gods and heroes.' },
    { word: 'lava', meaning: 'It is hot, melted rock from a volcano.' },
    { word: 'fern', meaning: 'This plant has no flowers, and it is older than the dinosaurs.' },
    { word: 'wasp', meaning: 'It has yellow and black stripes, and it can sting.' },
    { word: 'echo', meaning: 'Your voice comes back to you from the mountains.' },
  ],
};

/** Level 7, Big Sentence Row, on the 4x4: sentences with 4 words. */
export const longSentences = {
  easy: [
    { sentence: 'The moon shines bright.', meaning: 'It tells about a round light at night.' },
    { sentence: 'My cat drinks milk.', meaning: 'It tells what goes into a kitty\'s bowl.' },
    { sentence: 'Birds sing every day.', meaning: 'It tells about the music in the garden.' },
    { sentence: 'We eat warm soup.', meaning: 'It tells about a cosy dinner with spoons.' },
    { sentence: 'The dog runs fast.', meaning: 'It tells about an animal that chases a ball.' },
    { sentence: 'I like green apples.', meaning: 'It tells about a crunchy snack.' },
    { sentence: 'Ducks swim on ponds.', meaning: 'It tells how some birds cross the water.' },
    { sentence: 'Our robot can dance.', meaning: 'It tells about a machine that likes music.' },
    { sentence: 'Stars shine at night.', meaning: 'It tells about the lights in a dark sky.' },
    { sentence: 'She reads two books.', meaning: 'It tells about a girl who loves stories.' },
  ],
  medium: [
    { sentence: 'Bears sleep all winter.', meaning: 'It tells who takes a very long nap.' },
    { sentence: 'The wind moves clouds.', meaning: 'It tells who pushes the white things in the sky.' },
    { sentence: 'Owls hunt after dark.', meaning: 'It tells about birds that can see at night.' },
    { sentence: 'Ants carry huge leaves.', meaning: 'It tells how strong a tiny insect can be.' },
    { sentence: 'He hides behind trees.', meaning: 'It tells about a boy who does not want to be found.' },
    { sentence: 'Whales sing deep songs.', meaning: 'It tells about music under the sea.' },
    { sentence: 'Rain helps plants grow.', meaning: 'It tells why a garden likes grey days.' },
    { sentence: 'Zib fixes old clocks.', meaning: 'It tells about a robot with tiny tools.' },
    { sentence: 'Bats sleep upside down.', meaning: 'It tells about a strange way to take a nap.' },
    { sentence: 'Foxes live in dens.', meaning: 'It tells about the home of a red animal.' },
  ],
  hard: [
    { sentence: 'Water turns into ice.', meaning: 'It tells what happens to a lake when it is very cold.' },
    { sentence: 'Lions rest before noon.', meaning: 'It tells what big cats do in the morning.' },
    { sentence: 'Roots drink from soil.', meaning: 'It tells how a tree gets its water.' },
    { sentence: 'Echoes bounce off walls.', meaning: 'It tells how a sound comes back to you.' },
    { sentence: 'Comets cross the sky.', meaning: 'It tells about visitors with long, bright tails.' },
    { sentence: 'Clever crows open locks.', meaning: 'It tells about black birds that can solve puzzles.' },
    { sentence: 'Spring wakes the seeds.', meaning: 'It tells why the garden turns green after winter.' },
    { sentence: 'Rivers run to oceans.', meaning: 'It tells where fresh water ends its trip.' },
    { sentence: 'Nobody saw the ghost.', meaning: 'It tells why a spooky guest felt lonely.' },
    { sentence: 'Old maps hide clues.', meaning: 'It tells where pirates might look first.' },
  ],
};

/**
 * Level 5, Free Writer. The game picks words from every family and lays them out
 * as little phrases, such as "the brave robot". Every list needs at least 9.
 */
export const writerWords = {
  who: ['cat', 'dog', 'robot', 'girl', 'boy', 'dragon', 'star', 'rocket', 'fox', 'pirate', 'panda', 'friend', 'queen', 'whale'],
  does: ['loves', 'sees', 'finds', 'makes', 'eats', 'has', 'likes', 'wants', 'hugs', 'draws', 'chases', 'rides', 'paints', 'hides'],
  things: ['cake', 'moon', 'book', 'song', 'planet', 'boat', 'flower', 'game', 'kite', 'hat', 'story', 'castle'],
  describing: ['big', 'tiny', 'happy', 'brave', 'shiny', 'sleepy', 'funny', 'green', 'quiet', 'fluffy', 'magic', 'kind'],
  beforeNouns: ['the', 'a', 'my', 'your', 'our', 'this', 'that', 'every', 'one'],
  joining: ['and', 'with', 'is', 'on', 'in', 'near', 'under', 'like', 'for'],
  whereAndWhen: ['here', 'today', 'outside', 'tonight', 'slowly', 'loudly', 'always', 'again', 'home', 'inside', 'happily'],
};

// Chapter 1: the finger routing for the party's snack close-up (src/modules/party-snacks.js).
    function ch1SlicePointer(kind, x, y) {
      // The party's snack close-up (src/modules/party-snacks.js) takes the finger while it is open.
      if (partyCutOpen()) return void partyBeat().pointer(kind, x, y);
    }

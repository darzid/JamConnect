import { Logger } from './log';
import { JamConnector, JamConnectClient } from '../../jamconnect.ts';

let jc = new JamConnector("test", Tone, {enableLogging: true});
jc.playNote("tb303", "C3", 1, "16n", 0);
console.log("note played");
		
jc.sendMidiNoteOn(1, "C#3", 127);
jc.sendMidiNoteOff(1, "C#3");
console.log("sent midi noteOn + noteOff");
		
jc.sendMidiControlChange(1, 74, "cutoff", 100);
console.log("sent midi control change");
		
let jcClient = new JamConnectClient("jam303", document.getElementById("jamconnect"), true);
   
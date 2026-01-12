import Dexie from 'dexie';

export const db = new Dexie('LabHardwareDB');
db.version(1).stores({
  hardware: '++id, summary, location, labNumber, racLocation, connectedHardware'
});
// -------- The train: sending a message brings one through the station --------
export const trains = new EventTarget()
export const trainArrives = () => trains.dispatchEvent(new Event('arrive'))

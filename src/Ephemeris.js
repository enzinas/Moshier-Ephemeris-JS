import { kepler } from './utilities/kepler'
import Body from './classes/Body'
import Sol from './classes/Sol'
import Luna from './classes/Luna'
import Earth from './classes/Earth'
import HeliocentricOrbitalBody from './classes/HeliocentricOrbitalBody'
import Star from './classes/Star'
import Observer from './classes/Observer'
import { julian } from './utilities/julian'
import {
  validateKey
} from './utilities/validators'

export default class Ephemeris {
  constructor({
    year=0, month=0, day=0, hours=0, minutes=0, seconds=0,
    julianDate=null, // New parameter: direct Julian date input
    latitude=0.00, longitude=0.00, height=0.00,
    key=undefined,
    moonQuarterApproximationValue=1.5,
    calculateMotion=true,
    calculateShadows=false,
    calcHeliocentricLongitudesOnly=false
  }={}) {
    // Assumes UTC time OR direct Julian date input
    // * int year (> 0 C.E.) - required if julianDate not provided
    // * int month (0 - 11 || 0 = January, 11 = December) - required if julianDate not provided
    // * int day (1 - 31) - required if julianDate not provided
    // * int hours (0 - 23) - required if julianDate not provided
    // * int minutes (0 - 59) - required if julianDate not provided
    // * int seconds (0 - 59) - required if julianDate not provided
    // * float julianDate - Julian date (if provided, skips UTC conversion for performance)
    // * float latitude (-90 - +90)
    // * float longitude (-180 - +180)
    // * float height
    // * string OR array[string] key - ex: pass in "venus" or ["mercury", "venus"] or leave blank for all
    // * bool calculateMotion - whether or not this ephemeris instance should calculate how much the heliocentric bodies have moved in their orbits 1 second from now. Used for retrograde calculation. ** Requires a new instance of Ephemeris so disable if not needed for small performance boost **
    // * bool calculateShadows - flag for calculating whether or not heliocentric bodies are within a retrograde shadow period or not. ** Huge performance impact ** - disable unless needed.
    // * bool calcHeliocentricLongitudesOnly - flag for eliminating certain unnecessary calculations in the process of calculating the retrograde shadows. If enabled, only calculates the apparentLongitude of heliocentric bodies and skips Sun, Luna, Stars, etc.

    this._key = validateKey(key)
    this._calculateMotion = calculateMotion
    this._calcHeliocentricLongitudesOnly = calcHeliocentricLongitudesOnly
    this._calculateShadows = calculateShadows
    this._moonQuarterApproximationValue = moonQuarterApproximationValue

    // If julianDate is provided, use it directly; otherwise use UTC components
    if (julianDate !== null && julianDate !== undefined) {
      this.Observer = new Observer({latitude: latitude, longitude: longitude, height: height, julianDate: julianDate})
    } else {
      this.Observer = new Observer({latitude: latitude, longitude: longitude, height: height, year: year, month: month, day: day, hours: hours, minutes: minutes, seconds: seconds })
    }

    this.Earth = new Earth(new Body('earth'), this.Observer.Date)

    this.Results = this.CalculateKeys()

    // Add each result as a key to the ephemeris object
    this.Results.forEach(result => {
      this[result.key] = result
    })

    this.CalculateKeys = this.CalculateKeys.bind(this)
    this.CalculateBody = this.CalculateBody.bind(this)
  }

  CalculateKeys() {
    return !!this._key && this._key.length ? // if key array
      Body.KeysExceptEarth.filter(b => this._key.includes(b.key)).map(b => this.CalculateBody(b.key)) :
      Body.KeysExceptEarth.map(b => this.CalculateBody(b.key))
  }

  CalculateBody(bodyKey) {
    const body = new Body(bodyKey)
    switch(body.type) {
      case 'sun':
        if (this._calcHeliocentricLongitudesOnly) return {}
        return new Sol(body, this.Earth, this.Observer, this._calcHeliocentricLongitudesOnly)
      case 'luna':
        if (this._calcHeliocentricLongitudesOnly) return {}
        return new Luna({body: body, earthBody: this.Earth, observer: this.Observer, quarterApproximationValue: this._moonQuarterApproximationValue})
      case 'heliocentric':
        return new HeliocentricOrbitalBody(body, this.Earth, this.Observer, this._calculateMotion, this._calcHeliocentricLongitudesOnly, this._calculateShadows)
      case 'star':
        if (this._calcHeliocentricLongitudesOnly) return {}
        return new Star(body, this.Earth, this.Observer)
      default:
        throw new Error(`Celestial body with key: "${bodyKey}" or type "${body.type}" not found.`)
        break
    }
  }

  static CalculateDailyBody({startYear=0, startMonth=0, startDay=0, endYear=0, endMonth=0, endDay=0, hours=12, minutes=0, latitude=0.00, longitude=0.00, key=null}={}) {
    // Returns an array of ephemerii from startDate to endDate for 12pm noon UTC of each day
    // of the specific body
    const startDate = new Date(Date.UTC(startYear, startMonth, startDay, hours, minutes, 0))
    const endDate = new Date(Date.UTC(endYear, endMonth, endDay, hours, minutes, 0))
    const datesArray = []

    let currentDate = new Date(startDate)
    while(currentDate <= endDate) {
      datesArray.push(new Date(currentDate))
      currentDate = new Date(currentDate.setDate(currentDate.getDate() + 1))
    }

    const ephemerisArray = datesArray.map(date => {
      return new Ephemeris(
        {
          year: date.getFullYear(),
          month: date.getMonth(),
          day: date.getDate(),
          hours: date.getHours(),
          minutes: date.getMinutes(),
          seconds: date.getSeconds(),
          latitude: latitude,
          longitude: longitude,
          key: key
        }
      )
    })

    return ephemerisArray
  }

  static fromJulianDate({julianDate, latitude=0.00, longitude=0.00, height=0.00, key=undefined, moonQuarterApproximationValue=1.5, calculateMotion=true, calculateShadows=false, calcHeliocentricLongitudesOnly=false}={}) {
    // Convenience method to create an Ephemeris instance directly from a Julian date
    // This skips the UTC conversion process for better performance when you already have Julian dates
    // 
    // * float julianDate - Julian date (required)
    // * float latitude (-90 - +90)
    // * float longitude (-180 - +180)
    // * float height
    // * string OR array[string] key - ex: pass in "venus" or ["mercury", "venus"] or leave blank for all
    // * bool calculateMotion - whether or not this ephemeris instance should calculate how much the heliocentric bodies have moved in their orbits 1 second from now
    // * bool calculateShadows - flag for calculating whether or not heliocentric bodies are within a retrograde shadow period or not
    // * bool calcHeliocentricLongitudesOnly - flag for eliminating certain unnecessary calculations in the process of calculating the retrograde shadows
    
    if (julianDate === null || julianDate === undefined) {
      throw new Error('julianDate is required for fromJulianDate method')
    }
    
    return new Ephemeris({
      julianDate: julianDate,
      latitude: latitude,
      longitude: longitude,
      height: height,
      key: key,
      moonQuarterApproximationValue: moonQuarterApproximationValue,
      calculateMotion: calculateMotion,
      calculateShadows: calculateShadows,
      calcHeliocentricLongitudesOnly: calcHeliocentricLongitudesOnly
    })
  }

  static calcJulianDate({year=0, month=0, day=0, hours=0, minutes=0, seconds=0}={}) {
    // Direct access to Julian date calculation without creating an Ephemeris instance
    // This provides a lightweight way to convert Gregorian dates to Julian dates
    // 
    // * int year (> 0 C.E.) - required
    // * int month (1 - 12, where 1 = January, 12 = December) - required
    // * int day (1 - 31) - required
    // * int hours (0 - 23) - optional, defaults to 0
    // * int minutes (0 - 59) - optional, defaults to 0
    // * int seconds (0 - 59) - optional, defaults to 0
    // 
    // Returns: float - Julian date
    
    return julian.calcJulianDate({year, month, day, hours, minutes, seconds})
  }
}

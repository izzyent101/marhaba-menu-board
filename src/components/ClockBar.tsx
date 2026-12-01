import React, { useEffect, useState } from 'react';
import { ClockConfig,INK } from '../config';
import { WeatherConfig, useWeather } from '../weather';
import WeatherIcon from './WeatherIcon';
import LOGO from '../assets/logo.png';
import { SolarScene } from '../solar';
import { sceneAppearance } from '../sceneAppearance';
import SegmentDigits from './SegmentDigits';

interface Props {
  clock: ClockConfig;
  weather: WeatherConfig;
  scene:SolarScene;
  scale:number;
}

/**
 * A single sheet of smoked glass. Solar lighting changes its tint without
 * changing the actual date, clock or weather during a scene preview.
 */
export default function ClockBar({ clock, weather: weatherConfig,scene,scale }: Props) {
  const weather = useWeather(weatherConfig);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const weekday = now.toLocaleDateString('en-US', { weekday: 'long' });
  const monthDay = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

  const hourMin = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  const [clockDigits, meridiem] = hourMin.split(' ');
  const [hours, minutes] = clockDigits.split(':');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  const h = clock.height;
  const detailHeight = Math.min(h, 152 * scale);
  const glass=sceneAppearance(scene);
  const glassStyle={height:h,'--bar-height':`${h}px`,'--detail-height':`${detailHeight}px`,
    '--glass-left':glass.barLeft,'--glass-middle':glass.barMiddle,'--glass-right':glass.barRight,
    '--glass-rim':glass.rim,'--glass-accent':glass.accent,'--glass-reflection':glass.reflection,
    '--glass-sun':`${glass.sunX}%`
  } as React.CSSProperties;

  return (
    <div className="clock-bar" style={glassStyle}>

      <div className="clock-left">
        <div className="clock-date-stack">
          <span className="clock-weekday" style={{ fontSize: detailHeight * 0.16 }}>
            {weekday}
          </span>
          <span className="clock-date" style={{ color: clock.dateColor===INK.ivory?'#f7f5ee':clock.dateColor, fontSize: detailHeight * 0.49 }}>
            {monthDay}
          </span>
        </div>

        {weather && (
          <div className="weather" style={{ marginLeft: detailHeight * 0.16, paddingLeft:detailHeight * 0.16 }}>
            <WeatherIcon condition={weather.condition} isDay={scene.altitude>-.01} size={detailHeight * 0.36} />
            <span className="weather-temp" style={{ fontSize: detailHeight * 0.42 }}>
              {weather.temperature}
              <sup>°</sup>
            </span>
            <span className="weather-meta">
              <span className="weather-desc" style={{ fontSize: detailHeight * 0.19 }}>
                {weather.description}
              </span>
              {weatherConfig.showRange && (
                <span className="weather-range" style={{ fontSize: detailHeight * 0.16 }}>
                  <span>H {weather.high}°</span><span>L {weather.low}°</span>
                </span>
              )}
            </span>
          </div>
        )}
      </div>

      {clock.logo && (
        <span className="logo-wrap">
          <img
            className="clock-logo"
            src={LOGO}
            alt="Marhaba Grill"
            style={{ height: h * (clock.logoScale || 0.8) * .96 }}
            draggable={false}
          />
        </span>
      )}

      <time className="clock-time-stack" dateTime={now.toISOString()} aria-label={`${clockDigits}${clock.seconds?`:${seconds}`:''} ${meridiem}`} style={{ color: clock.timeColor===INK.ivory?'#f7f5ee':clock.timeColor }}>
        <span className="clock-time" aria-hidden="true">
          <SegmentDigits value={hours} height={h * 0.80} />
          <svg className="clock-colon" viewBox="0 0 12 80" width={h * 0.12} height={h * 0.80}>
            <circle cx="6" cy="28" r="2.5"/><circle cx="6" cy="52" r="2.5"/>
          </svg>
          <SegmentDigits value={minutes} height={h * 0.80} />
        </span>
        <span className={`clock-subdial ${clock.seconds?'':'clock-subdial-no-seconds'}`} aria-hidden="true">
          {clock.seconds && <span className="clock-seconds">
            <SegmentDigits value={seconds} height={h * 0.25} />
          </span>}
          <span className="clock-meridiem" style={{ fontSize: h * 0.185 }}>
            {meridiem}
          </span>
        </span>
      </time>
    </div>
  );
}

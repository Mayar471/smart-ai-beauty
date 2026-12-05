// Practical suggestions from the selected venue and the forecast for the event date.
export function occasionGuidance(setting, weather) {
  const indoor = setting === 'indoor';
  const guidance = indoor
    ? ['راعي حرارة المكان الداخلي واحملي طبقة خفيفة تُخلع بسهولة.']
    : setting === 'mixed'
      ? ['اختاري طبقات سهلة التعديل عند الانتقال بين الداخل والخارج.']
      : ['اختاري حذاءً مريحاً وثابتاً للمكان الخارجي.'];
  if (weather?.status !== 'available') return guidance;

  if (Number.isFinite(weather.min) && weather.min <= 12)
    guidance.push(indoor ? 'خذي طبقة دافئة لطريق الذهاب والعودة.' : 'أضيفي طبقة دافئة للوقت المتوقع في الخارج.');
  if (Number.isFinite(weather.max) && weather.max >= 29)
    guidance.push('اختاري أقمشة خفيفة تسمح بمرور الهواء عند الخروج.');
  if (Number.isFinite(weather.rainProbability) && weather.rainProbability >= 50)
    guidance.push('المطر محتمل؛ اختاري حذاءً مناسباً للأسطح المبللة عند الخروج.');
  if (Number.isFinite(weather.wind) && weather.wind >= 30 && !indoor)
    guidance.push('الرياح ملحوظة؛ اختاري قطعاً ثابتة يسهل تأمينها.');
  return guidance;
}

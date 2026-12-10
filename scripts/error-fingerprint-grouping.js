/**
 * Collapse a page of flow-step errors into problem groups.
 *
 * The fingerprint is the error code plus the message with its volatile parts
 * masked: record ids, quoted values and numbers differ on every record but say
 * nothing about what is wrong, so masking them is what makes hundreds of
 * errors read as a handful of decisions. Everything downstream consumes
 * groups, never individual errors, which caps AI spend during an error storm.
 */
function preSavePage (options) {
  var GROUP_CAP = 8
  var groups = {}
  var order = []
  var errors = options.data || []

  errors.forEach(function (error) {
    var message = String(error.message || '')
    // Mask ids before digits: Celigo/Mongo ids and UUIDs mix letters and
    // digits, so digit masking alone leaves them unique per record.
    var pattern = message
      .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<uuid>')
      .replace(/\b[0-9a-f]{24}\b/gi, '<id>')
      .replace(/\d+/g, '#')
      .replace(/'[^']*'/g, "'X'")
      .replace(/"[^"]*"/g, '"X"')
      .substring(0, 200)
    var key = (error.code || 'unknown') + '|' + (error.classification || '') + '|' + pattern

    if (!groups[key]) {
      groups[key] = {
        fingerprint: key,
        code: error.code || 'unknown',
        classification: error.classification || '',
        pattern: pattern,
        source: error.source || '',
        count: 0,
        firstSeen: error.occurredAt,
        lastSeen: error.occurredAt,
        sampleMessage: message,
        sampleErrorIds: []
      }
      order.push(key)
    }

    var group = groups[key]
    group.count += 1
    if (error.occurredAt && error.occurredAt < group.firstSeen) {
      group.firstSeen = error.occurredAt
    }
    if (error.occurredAt && error.occurredAt > group.lastSeen) {
      group.lastSeen = error.occurredAt
    }
    if (group.sampleErrorIds.length < 3 && error.errorId) {
      group.sampleErrorIds.push(error.errorId)
    }
  })

  var all = order.map(function (key) { return groups[key] })
  all.sort(function (a, b) { return b.count - a.count })

  var kept = all.slice(0, GROUP_CAP)
  kept.forEach(function (group) {
    group.errorsInPage = errors.length
    group.groupsInPage = all.length
    group.groupsTriaged = kept.length
    group.compression = errors.length && all.length
      ? Math.round(errors.length / all.length) : 0
  })
  return { data: kept }
}

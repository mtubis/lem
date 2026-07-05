<?php

namespace App\Enum;

enum ServiceName: string
{
    case STREAMING = 'Streaming';
    case ODDS = 'Odds';
    case DATA = 'Data';
    case MARKETS = 'Markets';
}